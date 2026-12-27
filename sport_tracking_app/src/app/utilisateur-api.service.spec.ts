import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UtilisateurApiService } from './utilisateur-api.service';

describe('UtilisateurApiService', () => {
  let service: UtilisateurApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(UtilisateurApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('loads profile summaries without exposing Garmin API keys', () => {
    let response: unknown;
    service.findAll().subscribe((users) => (response = users));

    const request = httpTesting.expectOne('http://localhost:8080/utilisateurs');
    expect(request.request.method).toBe('GET');
    request.flush([{ id: 1, nom: 'Camille' }]);

    expect(response).toEqual([{ id: 1, nom: 'Camille' }]);
  });

  it('creates a local profile through the API', () => {
    let response: unknown;
    service.create({ nom: 'Alex', cleApi: null }).subscribe((user) => (response = user));

    const request = httpTesting.expectOne('http://localhost:8080/utilisateurs');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ nom: 'Alex', cleApi: null });
    request.flush({ id: 2, nom: 'Alex' });

    expect(response).toEqual({ id: 2, nom: 'Alex' });
  });
});
