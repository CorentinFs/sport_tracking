import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { Seance } from './seance-api.service';

export interface VfcDataPoint {
  date: string;
  vfcMoyenneSemaine: number | null;
  vfcMoyenne: number | null;
  vfc_status: string | null;
}

export interface FrequenceCardiaqueDataPoint {
  date: string;
  minFrequenceCardiaque: number | null;
  moyenneFcRepos: number | null;
}

@Injectable({ providedIn: 'root' })
export class MetriqueApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8080/data';

  getSleepScore(userId: number, date: string): Observable<number | null> {
    return this.http.get<number | null>(`${this.baseUrl}/score-sommeil`, {
      params: new HttpParams().set('idUtilisateur', userId).set('date', date),
    });
  }

  getVfcHistory(userId: number, dateDebut: string, dateFin: string): Observable<VfcDataPoint[]> {
    return this.http.get<VfcDataPoint[]>(`${this.baseUrl}/vfc`, {
      params: new HttpParams()
        .set('idUtilisateur', userId)
        .set('dateDebut', dateDebut)
        .set('dateFin', dateFin),
    });
  }

  getHeartRateHistory(
    userId: number,
    dateDebut: string,
    dateFin: string,
  ): Observable<FrequenceCardiaqueDataPoint[]> {
    return this.http.get<FrequenceCardiaqueDataPoint[]>(`${this.baseUrl}/frequence-cardiaque`, {
      params: new HttpParams()
        .set('idUtilisateur', userId)
        .set('dateDebut', dateDebut)
        .set('dateFin', dateFin),
    });
  }

  syncDailyMetrics(userId: number, date: string): Observable<unknown> {
    return this.http.post<unknown>('http://localhost:8080/garmin/daily', null, {
      params: new HttpParams().set('idUtilisateur', userId).set('date', date),
    });
  }

  syncNightMetricsForPeriod(
    userId: number,
    dateDebut: string,
    dateFin: string,
  ): Observable<number> {
    return this.http.post<number>('http://localhost:8080/garmin/nights', null, {
      params: new HttpParams()
        .set('idUtilisateur', userId)
        .set('dateDebut', dateDebut)
        .set('dateFin', dateFin),
    });
  }

  syncActivitiesForPeriod(
    userId: number,
    dateDebut: string,
    dateFin: string,
  ): Observable<Seance[]> {
    return this.http.post<Seance[]>('http://localhost:8080/garmin/activities', null, {
      params: new HttpParams()
        .set('idUtilisateur', userId)
        .set('dateDebut', dateDebut)
        .set('dateFin', dateFin),
    });
  }

  getHttpStatus(error: unknown): number | null {
    return error instanceof HttpErrorResponse ? error.status : null;
  }
}
