import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Establecimiento,
  CrearEstablecimientoRequest,
  ActualizarEstablecimientoRequest
} from '../models/establecimiento.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class EstablecimientoService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/establecimientos`;

  /**
   * Obtener todos los establecimientos
   */
  getEstablecimientos(): Observable<Establecimiento[]> {
    return this.http.get<Establecimiento[]>(this.apiUrl);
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
}
