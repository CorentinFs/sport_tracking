import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { FacteursZones, SeanceApiService } from './seance-api.service';

describe('SeanceApiService', () => {
  let service: SeanceApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SeanceApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('loads and persists all five zone factors through the properties API', () => {
    const factors: FacteursZones = {
      facteur_t_zone_1: 1,
      facteur_t_zone_2: 1.2,
      facteur_t_zone_3: 1.4,
      facteur_t_zone_4: 1.6,
      facteur_t_zone_5: 1.8,
    };

    service.getFacteurs().subscribe((result) => expect(result).toEqual(factors));
    const getRequest = httpTesting.expectOne('http://localhost:8080/properties');
    expect(getRequest.request.method).toBe('GET');
    getRequest.flush(factors);

    service.updateFacteurs(factors).subscribe((result) => expect(result).toEqual(factors));
    const putRequest = httpTesting.expectOne('http://localhost:8080/properties');
    expect(putRequest.request.method).toBe('PUT');
    expect(putRequest.request.body).toEqual(factors);
    putRequest.flush(factors);
  });
});
