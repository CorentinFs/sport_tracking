import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface Utilisateur {
  id: number;
  nom: string;
}

export interface NouveauUtilisateur {
  nom: string;
  cleApi: string | null;
}

@Injectable({ providedIn: 'root' })
export class UtilisateurApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8080/utilisateurs';

  findAll(): Observable<Utilisateur[]> {
    return this.http.get<Utilisateur[]>(this.baseUrl);
  }

  create(user: NouveauUtilisateur): Observable<Utilisateur> {
    return this.http.post<Utilisateur>(this.baseUrl, user);
  }

  getHttpStatus(error: unknown): number | null {
    return error instanceof HttpErrorResponse ? error.status : null;
  }
}
