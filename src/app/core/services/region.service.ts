import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Region } from '../models/region.model';

@Injectable({
  providedIn: 'root'
})
export class RegionService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/regiones`;

  /**
   * Obtener todas las regiones
   */
  getRegiones(): Observable<Region[]> {
    return this.http.get<Region[]>(this.apiUrl);
  }

  /**
   * Obtener una región por código
   */
  getRegion(codigo: number): Observable<Region> {
    return this.http.get<Region>(`${this.apiUrl}/${codigo}`);
  }
}
