import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Modalidad } from '../models/modalidad.model';

@Injectable({
  providedIn: 'root'
})
export class ModalidadService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}`;

  /**
   * Obtener todas las modalidades
   */
  getModalidades(): Observable<Modalidad[]> {
    return this.http.get<Modalidad[]>(`${this.apiUrl}/modalidades`);
  }

  /**
   * Obtener modalidades por ID de programa
   */
  getModalidadesPorPrograma(programaId: number): Observable<Modalidad[]> {
    return this.http.get<Modalidad[]>(`${this.apiUrl}/programas/${programaId}/modalidades`);
  }

  /**
   * Obtener una modalidad por ID
   */
  getModalidad(id: number): Observable<Modalidad> {
    return this.http.get<Modalidad>(`${this.apiUrl}/modalidades/${id}`);
  }
}
