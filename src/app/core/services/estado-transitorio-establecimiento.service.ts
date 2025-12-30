import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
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
   * Listar todos los estados transitorios
   */
  listarEstadosTransitorios(): Observable<EstadoTransitorioEstablecimiento[]> {
    return this.http.get<EstadoTransitorioEstablecimiento[]>(this.apiUrl);
  }

  /**
   * Obtener un estado transitorio por ID
   */
  obtenerEstadoTransitorio(id: string): Observable<EstadoTransitorioEstablecimiento> {
    return this.http.get<EstadoTransitorioEstablecimiento>(`${this.apiUrl}/${id}`);
  }

  /**
   * Listar estados transitorios por establecimiento
   */
  listarPorEstablecimiento(codigoEstablecimiento: string): Observable<EstadoTransitorioEstablecimiento[]> {
    return this.http.get<EstadoTransitorioEstablecimiento[]>(
      `${this.apiUrl}/establecimiento/${codigoEstablecimiento}`
    );
  }

  /**
   * Listar estados activos en una fecha específica
   */
  listarActivosEnFecha(fecha: string): Observable<EstadoTransitorioEstablecimiento[]> {
    const params = new HttpParams().set('fecha', fecha);
    return this.http.get<EstadoTransitorioEstablecimiento[]>(`${this.apiUrl}/activos`, { params });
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
