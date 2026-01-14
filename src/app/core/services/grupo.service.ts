import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Grupo, CrearGrupoRequest, ActualizarGrupoRequest } from '../models/grupo.model';
import { AuditLog } from '../models/audit-log.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class GrupoService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/grupos`;

  /**
   * Obtener todos los grupos
   */
  getGrupos(): Observable<Grupo[]> {
    return this.http.get<Grupo[]>(this.apiUrl);
  }

  /**
   * Obtener un grupo por ID
   */
  getGrupo(id: number): Observable<Grupo> {
    return this.http.get<Grupo>(`${this.apiUrl}/${id}`);
  }

  /**
   * Obtener grupos de un establecimiento
   */
  getGruposPorEstablecimiento(codigo: string): Observable<Grupo[]> {
    return this.http.get<Grupo[]>(`${this.apiUrl}/establecimiento/${codigo}`);
  }

  /**
   * Crear un nuevo grupo
   */
  crearGrupo(data: CrearGrupoRequest): Observable<Grupo> {
    return this.http.post<Grupo>(this.apiUrl, data);
  }

  /**
   * Actualizar un grupo existente
   */
  actualizarGrupo(id: number, data: ActualizarGrupoRequest): Observable<Grupo> {
    return this.http.put<Grupo>(`${this.apiUrl}/${id}`, data);
  }

  /**
   * Eliminar un grupo
   */
  eliminarGrupo(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }

  /**
   * Obtener historial de cambios de todos los grupos de un establecimiento
   * @param codigo Código del establecimiento
   */
  getHistorialGruposPorEstablecimiento(codigo: string): Observable<AuditLog[]> {
    return this.http.get<AuditLog[]>(`${this.apiUrl}/establecimiento/${codigo}/historial`);
  }
}
