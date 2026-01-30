import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Entidad,
  EntidadesPaginadas,
  CrearEntidadRequest,
  ActualizarEntidadRequest,
  EntidadRegional,
  EntidadesRegionalesPaginadas,
  CrearEntidadRegionalRequest,
  ActualizarEntidadRegionalRequest
} from '../models/entidad.model';
import { Establecimiento } from '../models/establecimiento.model';
import { environment } from '../../../environments/environment';

export interface EntidadFiltros {
  activa?: boolean;
  tipo?: string;
  limit?: number;
  offset?: number;
}

export interface EntidadRegionalFiltros {
  activa?: boolean;
  limit?: number;
  offset?: number;
}

@Injectable({
  providedIn: 'root'
})
export class EntidadService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/entidades`;
  private apiUrlRegionales = `${environment.apiUrl}/entidades-regionales`;

  // ============= ENTIDADES =============

  /**
   * Obtener entidades con filtros opcionales (respuesta paginada)
   * @param filtros Filtros opcionales: activa, tipo, limit, offset
   */
  getEntidades(filtros?: EntidadFiltros): Observable<EntidadesPaginadas> {
    let params = new HttpParams();
    if (filtros) {
      if (filtros.activa !== undefined) {
        params = params.set('activa', filtros.activa.toString());
      }
      if (filtros.tipo) {
        params = params.set('tipo', filtros.tipo);
      }
      if (filtros.limit !== undefined) {
        params = params.set('limit', filtros.limit.toString());
      }
      if (filtros.offset !== undefined) {
        params = params.set('offset', filtros.offset.toString());
      }
    }
    return this.http.get<EntidadesPaginadas>(this.apiUrl, { params });
  }

  /**
   * Obtener solo entidades activas (atajo para getEntidades con activa=true)
   */
  getEntidadesActivas(): Observable<EntidadesPaginadas> {
    return this.getEntidades({ activa: true });
  }

  /**
   * Obtener entidad por ID
   */
  getEntidad(id: string): Observable<Entidad> {
    return this.http.get<Entidad>(`${this.apiUrl}/${id}`);
  }

  /**
   * Obtener entidades de una región específica
   */
  getEntidadesByRegion(regionCodigo: number): Observable<Entidad[]> {
    return this.http.get<Entidad[]>(`${environment.apiUrl}/regiones/${regionCodigo}/entidades`);
  }

  /**
   * Crear nueva entidad
   */
  crearEntidad(data: CrearEntidadRequest): Observable<void> {
    return this.http.post<void>(this.apiUrl, data);
  }

  /**
   * Actualizar entidad existente
   */
  actualizarEntidad(id: string, data: ActualizarEntidadRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, data);
  }

  /**
   * Eliminar entidad
   */
  eliminarEntidad(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // ============= ENTIDADES REGIONALES =============

  /**
   * Obtener entidades regionales con filtros opcionales (respuesta paginada)
   * @param filtros Filtros opcionales: activa, limit, offset
   */
  getEntidadesRegionales(filtros?: EntidadRegionalFiltros): Observable<EntidadesRegionalesPaginadas> {
    let params = new HttpParams();
    if (filtros) {
      if (filtros.activa !== undefined) {
        params = params.set('activa', filtros.activa.toString());
      }
      if (filtros.limit !== undefined) {
        params = params.set('limit', filtros.limit.toString());
      }
      if (filtros.offset !== undefined) {
        params = params.set('offset', filtros.offset.toString());
      }
    }
    return this.http.get<EntidadesRegionalesPaginadas>(this.apiUrlRegionales, { params });
  }

  /**
   * Obtener entidad regional por ID
   */
  getEntidadRegional(id: string): Observable<EntidadRegional> {
    return this.http.get<EntidadRegional>(`${this.apiUrlRegionales}/${id}`);
  }

  /**
   * Buscar entidades regionales por término de búsqueda
   */
  buscarEntidadesRegionales(termino: string): Observable<EntidadRegional[]> {
    return this.http.get<EntidadRegional[]>(`${this.apiUrlRegionales}/buscar?q=${encodeURIComponent(termino)}`);
  }

  /**
   * Obtener regiones donde opera una entidad
   */
  getRegionesByEntidad(entidadId: string): Observable<EntidadRegional[]> {
    return this.http.get<EntidadRegional[]>(`${this.apiUrl}/${entidadId}/regiones`);
  }

  /**
   * Obtener entidades regionales de una región específica
   */
  getEntidadesRegionalesByRegion(regionCodigo: number): Observable<EntidadRegional[]> {
    return this.http.get<EntidadRegional[]>(`${environment.apiUrl}/regiones/${regionCodigo}/entidades-regionales`);
  }

  /**
   * Crear nueva relación entidad-región
   */
  crearEntidadRegional(data: CrearEntidadRegionalRequest): Observable<void> {
    return this.http.post<void>(this.apiUrlRegionales, data);
  }

  /**
   * Actualizar relación entidad-región
   */
  actualizarEntidadRegional(id: string, data: ActualizarEntidadRegionalRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrlRegionales}/${id}`, data);
  }

  /**
   * Eliminar relación entidad-región
   */
  eliminarEntidadRegional(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrlRegionales}/${id}`);
  }

  /**
   * Obtener establecimientos relacionados a una entidad regional
   */
  getEstablecimientosByEntidadRegional(id: string): Observable<Establecimiento[]> {
    return this.http.get<Establecimiento[]>(`${this.apiUrlRegionales}/${id}/establecimientos`);
  }
}
