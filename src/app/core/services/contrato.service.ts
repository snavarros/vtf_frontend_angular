import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { environment } from "../../../environments/environment";
import { Observable } from "rxjs";
import { Contrato, CrearContratoRequest, ActualizarContratoRequest } from "../models/contrato.model";
import { ContratoAutocomplete } from "../models/contrato-autocomplete.model";

@Injectable({
  providedIn: 'root'
})
export class ContratoService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/contratos`;

  /**
   * Obtener todos los contratos
   */
  getContratos(): Observable<Contrato[]> {
    return this.http.get<Contrato[]>(this.apiUrl);
  }

  /**
   * Obtener un contrato por ID
   */
  getContrato(id: string): Observable<Contrato> {
    return this.http.get<Contrato>(`${this.apiUrl}/${id}`);
  }

  /**
   * Obtener solo contratos activos
   */
  getContratosActivos(): Observable<Contrato[]> {
    return this.http.get<Contrato[]>(`${this.apiUrl}/activos`);
  }

  /**
   * Crear un nuevo contrato
   */
  crearContrato(data: CrearContratoRequest): Observable<void> {
    return this.http.post<void>(this.apiUrl, data);
  }

  /**
   * Actualizar un contrato existente
   */
  actualizarContrato(id: string, data: ActualizarContratoRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, data);
  }

  /**
   * Eliminar un contrato
   */
  eliminarContrato(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  /**
   * Obtener contratos de un funcionario
   */
  getContratosPorFuncionario(funcionarioId: string): Observable<Contrato[]> {
    return this.http.get<Contrato[]>(`${environment.apiUrl}/funcionarios/${funcionarioId}/contratos`);
  }

  /**
   * Obtener contratos de un establecimiento
   */
  getContratosPorEstablecimiento(codigo: string): Observable<Contrato[]> {
    return this.http.get<Contrato[]>(`${environment.apiUrl}/establecimientos/${codigo}/contratos`);
  }

  /**
   * Buscar contratos con autocomplete
   * Busca por nombre de funcionario, RUT, establecimiento o entidad
   */
  buscarContratos(termino: string, limit: number = 10): Observable<ContratoAutocomplete[]> {
    return this.http.get<ContratoAutocomplete[]>(`${this.apiUrl}/buscar`, {
      params: { q: termino, limit: limit.toString() }
    });
  }
}