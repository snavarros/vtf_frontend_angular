import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Comuna } from '../models/comuna.model';

@Injectable({
  providedIn: 'root'
})
export class ComunaService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}`;

  /**
   * Obtener todas las comunas
   */
  getComunas(): Observable<Comuna[]> {
    return this.http.get<Comuna[]>(`${this.apiUrl}/comunas`);
  }

  /**
   * Obtener comunas por ID de provincia
   */
  getComunasPorProvincia(provinciaId: number): Observable<Comuna[]> {
    return this.http.get<Comuna[]>(`${this.apiUrl}/provincias/${provinciaId}/comunas`);
  }

  /**
   * Obtener una comuna por ID
   */
  getComuna(id: number): Observable<Comuna> {
    return this.http.get<Comuna>(`${this.apiUrl}/comunas/${id}`);
  }
}
