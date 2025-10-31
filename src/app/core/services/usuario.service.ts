import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Usuario,
  CrearUsuarioRequest,
  ActualizarUsuarioRequest,
  RolDisponible,
  CrearUsuarioResponse
} from '../models/usuario.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class UsuarioService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/usuarios`;
  private rolesUrl = `${environment.apiUrl}/roles`;

  /**
   * Obtener todos los usuarios
   */
  getUsuarios(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(this.apiUrl);
  }

  /**
   * Obtener usuario por ID
   */
  getUsuario(id: string): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.apiUrl}/${id}`);
  }

  /**
   * Crear nuevo usuario
   */
  crearUsuario(data: CrearUsuarioRequest): Observable<CrearUsuarioResponse> {
    return this.http.post<CrearUsuarioResponse>(this.apiUrl, data);
  }

  /**
   * Actualizar usuario existente
   */
  actualizarUsuario(id: string, data: ActualizarUsuarioRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, data);
  }

  /**
   * Eliminar usuario
   */
  eliminarUsuario(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  /**
   * Obtener lista de roles disponibles
   */
  getRoles(): Observable<RolDisponible[]> {
    return this.http.get<RolDisponible[]>(this.rolesUrl);
  }
}
