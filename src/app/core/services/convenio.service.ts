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
   * Obtener convenios activos
   */
  getConveniosActivos(): Observable<Convenio[]> {
    return this.http.get<Convenio[]>(`${this.apiUrl}/activos`);
  }

  /**
   * Obtener convenios vigentes
   */
  getConveniosVigentes(): Observable<Convenio[]> {
    return this.http.get<Convenio[]>(`${this.apiUrl}/vigentes`);
  }

  /**
   * Obtener convenios por entidad regional
   */
  getConveniosPorEntidadRegional(entidadRegionalId: string): Observable<Convenio[]> {
    return this.http.get<Convenio[]>(`${this.apiUrl}/entidad-regional/${entidadRegionalId}`);
  }

  /**
   * Obtener convenios por establecimiento
   */
  getConveniosPorEstablecimiento(codigo: string): Observable<Convenio[]> {
    return this.http.get<Convenio[]>(`${this.apiUrl}/establecimiento/${codigo}`);
  }

  /**
   * Obtener convenio por ID (UUID)
   */
  getConvenio(id: string): Observable<Convenio> {
    return this.http.get<Convenio>(`${this.apiUrl}/${id}`);
  }

  /**
   * Crear nuevo convenio
   */
  crearConvenio(data: CrearConvenioRequest): Observable<Convenio> {
    return this.http.post<Convenio>(this.apiUrl, data);
  }

  /**
   * Actualizar convenio existente
   */
  actualizarConvenio(id: string, data: ActualizarConvenioRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, data);
  }

  /**
   * Eliminar convenio
   */
  eliminarConvenio(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
