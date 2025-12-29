import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  ReconocimientoOficial,
  CrearReconocimientoOficialRequest,
  AprobarReconocimientoRequest,
  RechazarReconocimientoRequest,
  RevocarReconocimientoRequest
} from '../models/reconocimiento-oficial.model';

@Injectable({
  providedIn: 'root'
})
export class ReconocimientoOficialService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/reconocimientos-oficiales`;

  /**
   * Obtener todos los reconocimientos oficiales
   */
  getReconocimientos(): Observable<ReconocimientoOficial[]> {
    return this.http.get<ReconocimientoOficial[]>(this.apiUrl);
  }

  /**
   * Obtener reconocimiento oficial por ID
   */
  getReconocimientoPorId(id: string): Observable<ReconocimientoOficial> {
    return this.http.get<ReconocimientoOficial>(`${this.apiUrl}/${id}`);
  }

  /**
   * Obtener reconocimientos de un establecimiento
   */
  getReconocimientosPorEstablecimiento(establecimientoCodigo: string): Observable<ReconocimientoOficial[]> {
    return this.http.get<ReconocimientoOficial[]>(`${this.apiUrl}/establecimiento/${establecimientoCodigo}`);
  }

  /**
   * Crear nueva solicitud de reconocimiento oficial
   */
  crearReconocimiento(data: CrearReconocimientoOficialRequest): Observable<void> {
    return this.http.post<void>(this.apiUrl, data);
  }

  /**
   * Aprobar reconocimiento oficial
   */
  aprobarReconocimiento(id: string, data: AprobarReconocimientoRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/aprobar`, data);
  }

  /**
   * Rechazar reconocimiento oficial
   */
  rechazarReconocimiento(id: string, data: RechazarReconocimientoRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/rechazar`, data);
  }

  /**
   * Revocar reconocimiento oficial
   */
  revocarReconocimiento(id: string, data: RevocarReconocimientoRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/revocar`, data);
  }

  /**
   * Eliminar reconocimiento oficial
   */
  eliminarReconocimiento(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
