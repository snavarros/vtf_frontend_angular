import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Provincia } from '../models/provincia.model';

@Injectable({
  providedIn: 'root'
})
export class ProvinciaService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}`;

  /**
   * Obtener todas las provincias
   */
  getProvincias(): Observable<Provincia[]> {
    return this.http.get<Provincia[]>(`${this.apiUrl}/provincias`);
  }

  /**
   * Obtener provincias por código de región
   */
  getProvinciasPorRegion(regionCodigo: number): Observable<Provincia[]> {
    return this.http.get<Provincia[]>(`${this.apiUrl}/regiones/${regionCodigo}/provincias`);
  }

  /**
   * Obtener una provincia por ID
   */
  getProvincia(id: number): Observable<Provincia> {
    return this.http.get<Provincia>(`${this.apiUrl}/provincias/${id}`);
  }
}
