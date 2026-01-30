import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Establecimiento,
  CrearEstablecimientoRequest,
  ActualizarEstablecimientoRequest,
  EstablecimientosPaginados
} from '../models/establecimiento.model';
import { EstablecimientoAutocomplete } from '../models/establecimiento-autocomplete.model';
import { AuditLog } from '../models/audit-log.model';
import { environment } from '../../../environments/environment';

export interface EstablecimientoFiltros {
  estado?: string;
  modalidad_id?: number;
  limit?: number;
  offset?: number;
  page?: number;
}

@Injectable({
  providedIn: 'root'
})
export class EstablecimientoService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/establecimientos`;

  /**
   * Obtener establecimientos con filtros y paginación
   * @param filtros Filtros opcionales: estado, modalidad_id, limit, offset, page
   */
  getEstablecimientos(filtros?: EstablecimientoFiltros): Observable<EstablecimientosPaginados> {
    let params = new HttpParams();
    if (filtros) {
      if (filtros.estado) {
        params = params.set('estado', filtros.estado);
      }
      if (filtros.modalidad_id !== undefined) {
        params = params.set('modalidad_id', filtros.modalidad_id.toString());
      }
      if (filtros.limit !== undefined) {
        params = params.set('limit', filtros.limit.toString());
      }
      if (filtros.offset !== undefined) {
        params = params.set('offset', filtros.offset.toString());
      }
      if (filtros.page !== undefined) {
        params = params.set('page', filtros.page.toString());
      }
    }
    return this.http.get<EstablecimientosPaginados>(this.apiUrl, { params });
  }

  /**
   * Obtener establecimiento por código
   */
  getEstablecimiento(codigo: string): Observable<Establecimiento> {
    return this.http.get<Establecimiento>(`${this.apiUrl}/${codigo}`);
  }

  /**
   * Crear nuevo establecimiento
   */
  crearEstablecimiento(data: CrearEstablecimientoRequest): Observable<void> {
    return this.http.post<void>(this.apiUrl, data);
  }

  /**
   * Actualizar establecimiento existente
   */
  actualizarEstablecimiento(codigo: string, data: ActualizarEstablecimientoRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${codigo}`, data);
  }

  /**
   * Eliminar establecimiento
   */
  eliminarEstablecimiento(codigo: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${codigo}`);
  }

  /**
   * Buscar establecimientos para autocomplete
   * @param termino Término de búsqueda (código, nombre, RBD, comuna)
   * @param limite Límite de resultados (opcional, por defecto 15)
   */
  buscarEstablecimientos(termino: string, limite?: number): Observable<EstablecimientoAutocomplete[]> {
    let params = new HttpParams().set('q', termino);
    if (limite) {
      params = params.set('limit', limite.toString());
    }
    return this.http.get<EstablecimientoAutocomplete[]>(`${this.apiUrl}/buscar`, { params });
  }

  /**
   * Obtener historial de cambios de un establecimiento
   * @param codigo Código del establecimiento
   */
  getHistorial(codigo: string): Observable<AuditLog[]> {
    return this.http.get<AuditLog[]>(`${this.apiUrl}/${codigo}/historial`);
  }
}
