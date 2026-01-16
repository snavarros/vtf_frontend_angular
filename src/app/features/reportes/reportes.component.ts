import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NavbarComponent } from '../../core/components/navbar/navbar.component';
import { ReporteService } from '../../core/services/reporte.service';
import { AuthService } from '../../core/services/auth.service';
import { ProgramaService } from '../../core/services/programa.service';
import { FormatoReporte, EstadoReporteJob, TipoReporte } from '../../core/models/reporte.model';
import { Programa } from '../../core/models/programa.model';

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, NavbarComponent, FormsModule],
  templateUrl: './reportes.component.html'
})
export class ReportesComponent implements OnInit, OnDestroy {
  private readonly reporteService = inject(ReporteService);
  private readonly authService = inject(AuthService);
  private readonly programaService = inject(ProgramaService);
  private readonly router = inject(Router);

  currentUser = this.authService.currentUser;

  // Estado del formulario
  tipoReporte = signal<TipoReporte>('entidades_regionales');
  periodo = signal(this.reporteService.obtenerPeriodoActual());
  programaId = signal<number | null>(null);
  formato = signal<FormatoReporte>('PDF');
  generandoReporte = signal(false);

  // Lista de programas disponibles
  programas = signal<Programa[]>([]);
  cargandoProgramas = signal(false);

  // Tabla de reportes
  reportes = signal<EstadoReporteJob[]>([]);
  cargandoReportes = signal(false);
  private pollingInterval: any = null;

  ngOnInit(): void {
    this.cargarProgramas();
    this.cargarReportes();
    this.iniciarPolling();
  }

  ngOnDestroy(): void {
    this.detenerPolling();
  }

  cargarProgramas(): void {
    this.cargandoProgramas.set(true);
    this.programaService.getProgramas().subscribe({
      next: (programas) => {
        this.programas.set(programas);
        this.cargandoProgramas.set(false);
      },
      error: (error) => {
        console.error('Error cargando programas:', error);
        this.cargandoProgramas.set(false);
      }
    });
  }

  cargarReportes(): void {
    this.cargandoReportes.set(true);
    this.reporteService.listarReportes({ page: 1, limit: 50 }).subscribe({
      next: (response) => {
        this.reportes.set(response.reportes);
        this.cargandoReportes.set(false);
      },
      error: (error) => {
        console.error('Error cargando reportes:', error);
        this.cargandoReportes.set(false);
      }
    });
  }

  iniciarPolling(): void {
    // Actualizar cada 3 segundos
    this.pollingInterval = setInterval(() => {
      // Solo actualizar si hay reportes en proceso
      const hayReportesPendientes = this.reportes().some(
        r => r.estado === 'PENDING' || r.estado === 'PROCESSING'
      );

      if (hayReportesPendientes) {
        this.cargarReportes();
      }
    }, 3000);
  }

  detenerPolling(): void {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
  }

  generarReporte(): void {
    if (!this.periodo()) {
      alert('Por favor selecciona un período');
      return;
    }

    this.generandoReporte.set(true);

    const request: any = {
      periodo: this.periodo(),
      formato: this.formato(),
      tipo: this.tipoReporte()
    };

    const programaIdValue = this.programaId();
    if (programaIdValue !== null) {
      request.programa_id = programaIdValue;
    }

    console.log('[Reportes] Generando reporte con request:', request);

    this.reporteService.solicitarReporteEntidadesRegionales(request).subscribe({
      next: (response) => {
        console.log('Reporte solicitado, job_id:', response.job_id);
        this.generandoReporte.set(false);

        // Actualizar la tabla inmediatamente
        this.cargarReportes();

        // Mostrar mensaje de éxito
        alert(`Reporte solicitado correctamente. Job ID: ${response.job_id}\nEl reporte aparecerá en la tabla cuando esté listo.`);
      },
      error: (error) => {
        console.error('[Reportes] Error:', error);
        this.generandoReporte.set(false);

        let errorMsg = 'No se pudo solicitar el reporte';
        if (error.error?.error) {
          errorMsg = error.error.error;
        } else if (error.error?.mensaje) {
          errorMsg = error.error.mensaje;
        } else if (error.message) {
          errorMsg = error.message;
        }

        alert(`Error: ${errorMsg}`);
      }
    });
  }

  descargarReporte(reporte: EstadoReporteJob): void {
    if (reporte.estado !== 'COMPLETED') {
      alert('El reporte aún no está listo para descargar');
      return;
    }

    const extension = reporte.formato === 'PDF' ? 'pdf' : 'xlsx';
    const nombreArchivo = `reporte_${reporte.tipo}_${reporte.periodo}.${extension}`;

    this.reporteService.descargarReporte(reporte.job_id, nombreArchivo).subscribe({
      next: () => {
        console.log('Descarga iniciada correctamente');
      },
      error: (error) => {
        console.error('Error descargando reporte:', error);
        let errorMsg = 'No se pudo descargar el reporte';
        if (error.error?.error) {
          errorMsg = error.error.error;
        } else if (error.status === 401) {
          errorMsg = 'Sesión expirada. Por favor inicia sesión nuevamente.';
        } else if (error.status === 404) {
          errorMsg = 'El archivo no fue encontrado o ha sido eliminado.';
        } else if (error.message) {
          errorMsg = error.message;
        }
        alert(`Error: ${errorMsg}`);
      }
    });
  }

  getEstadoConfig(estado: string): { color: string; texto: string; icono: string } {
    switch (estado) {
      case 'PENDING':
        return {
          color: 'bg-yellow-100 text-yellow-800 border-yellow-300',
          texto: 'Pendiente',
          icono: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z'
        };
      case 'PROCESSING':
        return {
          color: 'bg-blue-100 text-blue-800 border-blue-300',
          texto: 'Procesando',
          icono: 'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15'
        };
      case 'COMPLETED':
        return {
          color: 'bg-green-100 text-green-800 border-green-300',
          texto: 'Completado',
          icono: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z'
        };
      case 'FAILED':
        return {
          color: 'bg-red-100 text-red-800 border-red-300',
          texto: 'Fallido',
          icono: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z'
        };
      default:
        return {
          color: 'bg-gray-100 text-gray-800 border-gray-300',
          texto: estado,
          icono: 'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'
        };
    }
  }

  formatearFecha(fecha: string): string {
    const date = new Date(fecha);
    return date.toLocaleDateString('es-CL', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  formatearTipo(tipo: string): string {
    return tipo.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }

  formatearPeriodo(periodo: string): string {
    return this.reporteService.formatearPeriodo(periodo);
  }

  onProgramaChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.programaId.set(value ? parseInt(value, 10) : null);
  }

  onTipoReporteChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as TipoReporte;
    this.tipoReporte.set(value);

    // Si el tipo es "grupos", forzar formato XLSX
    if (value === 'grupos') {
      this.formato.set('XLSX');
    }
  }

  volver(): void {
    this.router.navigate(['/dashboard']);
  }

  get puedeGenerarReportes(): boolean {
    return this.authService.hasAnyPermission(['entidad:leer', 'entidad:gestionar']);
  }
}
