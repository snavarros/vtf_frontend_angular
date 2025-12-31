import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  EstadoTransitorioEstablecimiento,
  CrearEstadoTransitorioRequest,
  ActualizarEstadoTransitorioRequest
} from '../models/estado-transitorio-establecimiento.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class EstadoTransitorioEstablecimientoService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/estados-transitorios`;

  /**
   * Listar todos los estados transitorios (histórico completo: activos e inactivos)
   */
  listarEstadosTransitorios(): Observable<EstadoTransitorioEstablecimiento[]> {
    return this.http.get<EstadoTransitorioEstablecimiento[]>(this.apiUrl);
  }

  /**
   * Listar solo estados transitorios activos
   */
  listarEstadosActivos(): Observable<EstadoTransitorioEstablecimiento[]> {
    return this.http.get<EstadoTransitorioEstablecimiento[]>(`${this.apiUrl}/activos`);
  }

  /**
   * Obtener un estado transitorio por ID
   */
  obtenerEstadoTransitorio(id: string): Observable<EstadoTransitorioEstablecimiento> {
    return this.http.get<EstadoTransitorioEstablecimiento>(`${this.apiUrl}/${id}`);
  }

  /**
   * Listar estados transitorios por establecimiento (histórico completo)
   */
  listarPorEstablecimiento(codigoEstablecimiento: string): Observable<EstadoTransitorioEstablecimiento[]> {
    return this.http.get<EstadoTransitorioEstablecimiento[]>(
      `${this.apiUrl}/establecimiento/${codigoEstablecimiento}`
    );
  }

  /**
   * Obtener estado transitorio activo de un establecimiento
   */
  obtenerEstadoActivoEstablecimiento(codigoEstablecimiento: string): Observable<EstadoTransitorioEstablecimiento | null> {
    return this.http.get<EstadoTransitorioEstablecimiento | null>(
      `${this.apiUrl}/establecimiento/${codigoEstablecimiento}/activo`
    );
  }

  /**
   * Crear nuevo estado transitorio
   */
  crearEstadoTransitorio(data: CrearEstadoTransitorioRequest): Observable<void> {
    return this.http.post<void>(this.apiUrl, data);
  }

  /**
   * Actualizar estado transitorio existente
   */
  actualizarEstadoTransitorio(
    id: string,
    data: ActualizarEstadoTransitorioRequest
  ): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, data);
  }

  /**
   * Eliminar estado transitorio
   */
  eliminarEstadoTransitorio(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
