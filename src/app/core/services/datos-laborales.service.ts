import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  DatosLaborales,
  CrearDatosLaboralesRequest,
  ActualizarDatosLaboralesRequest
} from '../models/datos-laborales.model';

@Injectable({
  providedIn: 'root'
})
export class DatosLaboralesService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/datos-laborales`;

  /**
   * Obtener todos los datos laborales
   */
  getDatosLaborales(): Observable<DatosLaborales[]> {
    return this.http.get<DatosLaborales[]>(this.apiUrl);
  }

  /**
   * Obtener datos laborales por ID
   */
  getDatosLaboralesPorId(id: string): Observable<DatosLaborales> {
    return this.http.get<DatosLaborales>(`${this.apiUrl}/${id}`);
  }

  /**
   * Obtener datos laborales de un funcionario
   */
  getDatosLaboralesPorFuncionario(funcionarioId: string): Observable<DatosLaborales[]> {
    return this.http.get<DatosLaborales[]>(`${this.apiUrl}/funcionario/${funcionarioId}`);
  }

  /**
   * Crear nuevos datos laborales
   */
  crearDatosLaborales(data: CrearDatosLaboralesRequest): Observable<void> {
    return this.http.post<void>(this.apiUrl, data);
  }

  /**
   * Actualizar datos laborales existentes
   */
  actualizarDatosLaborales(id: string, data: ActualizarDatosLaboralesRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, data);
  }

  /**
   * Eliminar datos laborales
   */
  eliminarDatosLaborales(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
