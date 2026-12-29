import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MetriqueApiService } from './metrique-api.service';

describe('MetriqueApiService', () => {
  let service: MetriqueApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(MetriqueApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('requests the sleep score and recovery histories for the selected profile and dates', () => {
    service.getSleepScore(4, '2026-12-28').subscribe();
    service.getVfcHistory(4, '2026-12-22', '2026-12-28').subscribe();
    service.getHeartRateHistory(4, '2026-12-22', '2026-12-28').subscribe();

    const sleepRequest = httpTesting.expectOne(
      (request) => request.url === 'http://localhost:8080/data/score-sommeil',
    );
    expect(sleepRequest.request.method).toBe('GET');
    expect(sleepRequest.request.params.get('idUtilisateur')).toBe('4');
    expect(sleepRequest.request.params.get('date')).toBe('2026-12-28');
    sleepRequest.flush(82);

    const vfcRequest = httpTesting.expectOne(
      (request) => request.url === 'http://localhost:8080/data/vfc',
    );
    expect(vfcRequest.request.params.get('idUtilisateur')).toBe('4');
    expect(vfcRequest.request.params.get('dateDebut')).toBe('2026-12-22');
    expect(vfcRequest.request.params.get('dateFin')).toBe('2026-12-28');
    vfcRequest.flush([]);

    const heartRateRequest = httpTesting.expectOne(
      (request) => request.url === 'http://localhost:8080/data/frequence-cardiaque',
    );
    expect(heartRateRequest.request.params.get('idUtilisateur')).toBe('4');
    expect(heartRateRequest.request.params.get('dateDebut')).toBe('2026-12-22');
    expect(heartRateRequest.request.params.get('dateFin')).toBe('2026-12-28');
    heartRateRequest.flush([]);
  });

  it('posts Garmin sync requests for the selected profile', () => {
    service.syncDailyMetrics(4, '2026-12-28').subscribe();
    service.syncActivities(4).subscribe();

    const dailyRequest = httpTesting.expectOne(
      (request) => request.url === 'http://localhost:8080/garmin/daily',
    );
    expect(dailyRequest.request.method).toBe('POST');
    expect(dailyRequest.request.params.get('idUtilisateur')).toBe('4');
    expect(dailyRequest.request.params.get('date')).toBe('2026-12-28');
    dailyRequest.flush(null);

    const activitiesRequest = httpTesting.expectOne(
      (request) => request.url === 'http://localhost:8080/garmin/activities',
    );
    expect(activitiesRequest.request.method).toBe('POST');
    expect(activitiesRequest.request.params.get('idUtilisateur')).toBe('4');
    expect(activitiesRequest.request.params.has('dateDebut')).toBe(false);
    activitiesRequest.flush([]);

    service.syncActivitiesForPeriod(4, '2026-12-01', '2026-12-28').subscribe();
    const periodRequest = httpTesting.expectOne(
      (request) => request.url === 'http://localhost:8080/garmin/activities',
    );
    expect(periodRequest.request.method).toBe('POST');
    expect(periodRequest.request.params.get('idUtilisateur')).toBe('4');
    expect(periodRequest.request.params.get('dateDebut')).toBe('2026-12-01');
    expect(periodRequest.request.params.get('dateFin')).toBe('2026-12-28');
    periodRequest.flush([]);
  });
});
