import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Convenio,
  CrearConvenioRequest,
  ActualizarConvenioRequest
} from '../models/convenio.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ConvenioService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/convenios`;

  /**
   * Obtener todos los convenios
   */
  getConvenios(): Observable<Convenio[]> {
    return this.http.get<Convenio[]>(this.apiUrl);
  }

  /**
   * Obtener convenio por ID
   */
  getConvenio(id: number): Observable<Convenio> {
    return this.http.get<Convenio>(`${this.apiUrl}/${id}`);
  }

  /**
   * Crear nuevo convenio
   */
  crearConvenio(data: CrearConvenioRequest): Observable<void> {
    return this.http.post<void>(this.apiUrl, data);
  }

  /**
   * Actualizar convenio existente
   */
  actualizarConvenio(id: number, data: ActualizarConvenioRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, data);
  }

  /**
   * Eliminar convenio
   */
  eliminarConvenio(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
