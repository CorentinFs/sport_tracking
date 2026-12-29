import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface Seance {
  id: number;
  idUtilisateur: number;
  typeSport: string | null;
  typeSeance: string | null;
  tZone1: number | null;
  tZone2: number | null;
  tZone3: number | null;
  tZone4: number | null;
  tZone5: number | null;
  distance: number | null;
  puissanceMoyenne: number | null;
  fcMoyenne: number | null;
  date: string | null;
  commentaire: string | null;
}

export interface FacteursZones {
  facteur_t_zone_1: number;
  facteur_t_zone_2: number;
  facteur_t_zone_3: number;
  facteur_t_zone_4: number;
  facteur_t_zone_5: number;
}

@Injectable({ providedIn: 'root' })
export class SeanceApiService {
  private readonly http = inject(HttpClient);

  findForMonth(userId: number, dateDebut: string, dateFin: string): Observable<Seance[]> {
    return this.http.get<Seance[]>('http://localhost:8080/data/seances/mois', {
      params: new HttpParams()
        .set('idUtilisateur', userId)
        .set('dateDebut', dateDebut)
        .set('dateFin', dateFin),
    });
  }

  getFacteurs(): Observable<FacteursZones> {
    return this.http.get<FacteursZones>('http://localhost:8080/properties');
  }

  updateFacteurs(facteurs: FacteursZones): Observable<FacteursZones> {
    return this.http.put<FacteursZones>('http://localhost:8080/properties', facteurs);
  }

  updateComment(userId: number, seanceId: number, commentaire: string): Observable<void> {
    return this.http.patch<void>(
      `http://localhost:8080/data/seances/${seanceId}/commentaire`,
      { commentaire },
      { params: new HttpParams().set('idUtilisateur', userId) },
    );
  }

  updatePower(userId: number, seanceId: number, puissanceMoyenne: number | null): Observable<void> {
    return this.http.patch<void>(
      `http://localhost:8080/data/seances/${seanceId}/puissance`,
      { puissanceMoyenne },
      { params: new HttpParams().set('idUtilisateur', userId) },
    );
  }

  updateHeartRate(userId: number, seanceId: number, fcMoyenne: number | null): Observable<void> {
    return this.http.patch<void>(
      `http://localhost:8080/data/seances/${seanceId}/frequence-cardiaque`,
      { fcMoyenne },
      { params: new HttpParams().set('idUtilisateur', userId) },
    );
  }

  getHttpStatus(error: unknown): number | null {
    return error instanceof HttpErrorResponse ? error.status : null;
  }
}
