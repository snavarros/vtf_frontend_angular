
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ActualizarFuncionarioRequest, CrearFuncionarioRequest, Funcionario } from '../models/funcionario.model';

@Injectable({
  providedIn: 'root'
})
export class FuncionarioService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/funcionarios`;

  /**
   * Obtener todos los funcionarios
   */
  getFuncionarios(): Observable<Funcionario[]> {
    return this.http.get<Funcionario[]>(this.apiUrl);
  }

/**
   * Obtener funcionario por código
   */
  getFuncionario(id: string): Observable<Funcionario> {
    return this.http.get<Funcionario>(`${this.apiUrl}/${id}`);
  }

  /**
   * Crear nuevo Funcionario
   */
  crearFuncionario(data: CrearFuncionarioRequest): Observable<void> {
    return this.http.post<void>(this.apiUrl, data);
  }

  /**
   * Actualizar Funcionario existente
   */
  actualizarFuncionario(id: string, data: ActualizarFuncionarioRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, data);
  }

  /**
   * Eliminar Funcionario
   */
  eliminarFuncionario(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  /**
   * Buscar funcionarios por término de búsqueda
   */
  buscarFuncionarios(termino: string): Observable<Funcionario[]> {
    return this.http.get<Funcionario[]>(`${this.apiUrl}/buscar?q=${encodeURIComponent(termino)}`);
  }

}