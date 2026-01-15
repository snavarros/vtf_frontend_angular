import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, interval, switchMap, takeWhile, tap, filter, take, map } from 'rxjs';
import {
  SolicitudReporteEntidadesRegionalesRequest,
  SolicitudReporteResponse,
  EstadoReporteJob
} from '../models/reporte.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ReporteService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/reportes`;

  /**
   * Solicita la generación de un reporte PDF de entidades regionales
   * Retorna 202 Accepted con job_id
   */
  solicitarReporteEntidadesRegionales(request: SolicitudReporteEntidadesRegionalesRequest): Observable<SolicitudReporteResponse> {
    const url = `${this.apiUrl}/entidades-regionales`;
    console.log('[ReporteService] POST', url, request);
    return this.http.post<SolicitudReporteResponse>(url, request);
  }

  /**
   * Consulta el estado de un job de reporte
   */
  consultarEstadoJob(jobId: string): Observable<EstadoReporteJob> {
    return this.http.get<EstadoReporteJob>(
      `${this.apiUrl}/jobs/${jobId}`
    );
  }

  /**
   * Genera un reporte y espera hasta que esté completado (polling)
   * Retorna información del job cuando está listo
   *
   * @param request Datos de la solicitud
   * @param maxIntentos Número máximo de intentos de polling (default: 60)
   * @param intervaloMs Intervalo entre intentos en ms (default: 1000)
   * @returns Observable con el jobId cuando esté listo
   */
  generarYEsperarReporte(
    request: SolicitudReporteEntidadesRegionalesRequest,
    maxIntentos: number = 60, // máximo 1 minuto (60 * 1s)
    intervaloMs: number = 1000 // cada 1 segundo
  ): Observable<string> {
    let intentos = 0;

    return this.solicitarReporteEntidadesRegionales(request).pipe(
      switchMap(response => {
        console.log(`[Reporte] Job creado: ${response.job_id}`);

        return interval(intervaloMs).pipe(
          switchMap(() => this.consultarEstadoJob(response.job_id)),
          tap(estado => {
            intentos++;
            console.log(`[Reporte] Intento ${intentos}/${maxIntentos} - Estado: ${estado.estado}`);
          }),
          takeWhile(
            estado => {
              // Continuar mientras esté pendiente o procesando y no hayamos excedido intentos
              const deberaEsperar = estado.estado === 'PENDING' || estado.estado === 'PROCESSING';
              const noExcedioIntentos = intentos < maxIntentos;
              return deberaEsperar && noExcedioIntentos;
            },
            true // incluir el último valor emitido
          ),
          filter(estado => {
            // Solo emitir cuando esté completado, fallido o timeout
            return estado.estado === 'COMPLETED' || estado.estado === 'FAILED' || intentos >= maxIntentos;
          }),
          take(1), // tomar solo el primer valor que pase el filtro
          switchMap(estado => {
            if (estado.estado === 'COMPLETED') {
              console.log(`[Reporte] ✅ Reporte completado: ${estado.job_id}`);
              return [estado.job_id];
            } else if (estado.estado === 'FAILED') {
              const error = estado.error_mensaje || 'Error desconocido generando reporte';
              console.error(`[Reporte] ❌ Error: ${error}`);
              throw new Error(error);
            } else if (intentos >= maxIntentos) {
              console.error('[Reporte] ⏱️ Timeout excedido');
              throw new Error('Timeout: El reporte está tardando demasiado. Intente nuevamente más tarde.');
            }
            throw new Error('Estado inesperado del reporte');
          })
        );
      })
    );
  }

  /**
   * Descarga un archivo de reporte usando el endpoint de descarga
   * Incluye autenticación mediante HttpClient
   */
  descargarReporte(jobId: string, nombreArchivo: string): Observable<void> {
    const downloadUrl = `${this.apiUrl}/jobs/${jobId}/download`;

    console.log(`[Reporte] 📥 Descargando: ${nombreArchivo}`);

    return this.http.get(downloadUrl, {
      responseType: 'blob',
      observe: 'response'
    }).pipe(
      tap(response => {
        if (response.body) {
          // Crear blob URL y descargar
          const blob = new Blob([response.body], {
            type: response.headers.get('content-type') || 'application/octet-stream'
          });
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = nombreArchivo;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);

          console.log(`[Reporte] ✅ Descarga completada: ${nombreArchivo}`);
        }
      }),
      map(() => void 0)
    );
  }

  /**
   * Obtiene el período actual en formato YYYY-MM
   */
  obtenerPeriodoActual(): string {
    const fecha = new Date();
    const año = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    return `${año}-${mes}`;
  }

  /**
   * Convierte un período en formato legible
   * Ej: '2025-01' -> 'Enero 2025'
   */
  formatearPeriodo(periodo: string): string {
    const [año, mes] = periodo.split('-');
    const meses = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    const mesIndex = parseInt(mes) - 1;
    return `${meses[mesIndex]} ${año}`;
  }

  /**
   * Lista todos los reportes generados con paginación
   */
  listarReportes(params?: {
    page?: number;
    limit?: number;
    estado?: string;
    tipo?: string;
    formato?: string;
  }): Observable<{
    reportes: EstadoReporteJob[];
    page: number;
    limit: number;
    total: number;
  }> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.estado) queryParams.append('estado', params.estado);
    if (params?.tipo) queryParams.append('tipo', params.tipo);
    if (params?.formato) queryParams.append('formato', params.formato);

    const url = `${this.apiUrl}/jobs?${queryParams.toString()}`;
    return this.http.get<{
      reportes: EstadoReporteJob[];
      page: number;
      limit: number;
      total: number;
    }>(url);
  }
}
