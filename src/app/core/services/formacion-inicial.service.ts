import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  FormacionInicial,
  CrearFormacionInicialRequest,
  ActualizarFormacionInicialRequest
} from '../models/formacion-inicial.model';

@Injectable({
  providedIn: 'root'
})
export class FormacionInicialService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/formacion-inicial`;

  /**
   * Obtener toda la formación inicial
   */
  getFormacionInicial(): Observable<FormacionInicial[]> {
    return this.http.get<FormacionInicial[]>(this.apiUrl);
  }

  /**
   * Obtener formación inicial por ID
   */
  getFormacionInicialPorId(id: string): Observable<FormacionInicial> {
    return this.http.get<FormacionInicial>(`${this.apiUrl}/${id}`);
  }

  /**
   * Obtener formación inicial de un funcionario
   */
  getFormacionInicialPorFuncionario(funcionarioId: string): Observable<FormacionInicial[]> {
    return this.http.get<FormacionInicial[]>(`${this.apiUrl}/funcionario/${funcionarioId}`);
  }

  /**
   * Crear nueva formación inicial
   */
  crearFormacionInicial(data: CrearFormacionInicialRequest): Observable<void> {
    return this.http.post<void>(this.apiUrl, data);
  }

  /**
   * Actualizar formación inicial existente
   */
  actualizarFormacionInicial(id: string, data: ActualizarFormacionInicialRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, data);
  }

  /**
   * Eliminar formación inicial
   */
  eliminarFormacionInicial(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
