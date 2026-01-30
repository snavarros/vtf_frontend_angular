import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ConvenioService } from '../../../core/services/convenio.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Convenio } from '../../../core/models/convenio.model';
import * as XLSX from 'xlsx';

type SortField = 'entidad' | 'establecimiento' | 'fecha_inicio' | 'fecha_termino';
type SortDirection = 'asc' | 'desc';

@Component({
  selector: 'app-lista-convenios',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-convenios.component.html',
  styleUrl: './lista-convenios.component.css'
})
export class ListaConveniosComponent implements OnInit {
  private readonly convenioService = inject(ConvenioService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  // Datos originales
  conveniosOriginales = signal<Convenio[]>([]);
  loading = signal(true);
  error = signal('');

  // Filtros
  filtroEstado = signal<string>('todos'); // todos, vigente, vencido, inactivo
  filtroTexto = signal<string>('');

  // Ordenamiento
  sortField = signal<SortField>('entidad');
  sortDirection = signal<SortDirection>('asc');

  // Permisos del usuario
  puedeVer = signal(false);
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  // Computed: Lista filtrada y ordenada
  convenios = computed(() => {
    let resultado = [...this.conveniosOriginales()];

    // Aplicar filtro de texto
    const texto = this.filtroTexto().toLowerCase().trim();
    if (texto) {
      resultado = resultado.filter(convenio =>
        convenio.entidad_regional.entidad.nombre.toLowerCase().includes(texto) ||
        convenio.establecimiento.nombre.toLowerCase().includes(texto) ||
        convenio.establecimiento.codigo.toLowerCase().includes(texto)
      );
    }

    // Aplicar filtro de estado (unificado con vigencia)
    const estadoFiltro = this.filtroEstado();
    if (estadoFiltro !== 'todos') {
      resultado = resultado.filter(convenio => {
        switch (estadoFiltro) {
          case 'vigente':
            return this.estaVigente(convenio);
          case 'vencido':
            return convenio.activo && !this.estaVigente(convenio);
          case 'inactivo':
            return !convenio.activo;
          default:
            return true;
        }
      });
    }

    // Aplicar ordenamiento
    const field = this.sortField();
    const direction = this.sortDirection();

    resultado.sort((a, b) => {
      let valueA: string;
      let valueB: string;

      switch (field) {
        case 'entidad':
          valueA = a.entidad_regional.entidad.nombre.toLowerCase();
          valueB = b.entidad_regional.entidad.nombre.toLowerCase();
          break;
        case 'establecimiento':
          valueA = a.establecimiento.nombre.toLowerCase();
          valueB = b.establecimiento.nombre.toLowerCase();
          break;
        case 'fecha_inicio':
          valueA = a.fecha_inicio;
          valueB = b.fecha_inicio;
          break;
        case 'fecha_termino':
          valueA = a.fecha_termino || '9999-12-31';
          valueB = b.fecha_termino || '9999-12-31';
          break;
        default:
          valueA = a.entidad_regional.entidad.nombre.toLowerCase();
          valueB = b.entidad_regional.entidad.nombre.toLowerCase();
      }

      if (valueA < valueB) return direction === 'asc' ? -1 : 1;
      if (valueA > valueB) return direction === 'asc' ? 1 : -1;
      return 0;
    });

    return resultado;
  });

  ngOnInit(): void {
    this.verificarPermisos();
    this.cargarConvenios();
  }

  private verificarPermisos(): void {
    this.puedeVer.set(
      this.authService.hasAnyPermission(['convenio:leer', 'convenio:gestionar'])
    );
    this.puedeCrear.set(
      this.authService.hasAnyPermission(['convenio:crear', 'convenio:gestionar'])
    );
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['convenio:editar', 'convenio:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['convenio:eliminar', 'convenio:gestionar'])
    );
  }

  private cargarConvenios(): void {
    this.loading.set(true);
    this.error.set('');

    this.convenioService.getConvenios().subscribe({
      next: (data) => {
        this.conveniosOriginales.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Error al cargar los convenios');
        this.loading.set(false);
      }
    });
  }

  sortBy(field: SortField): void {
    if (this.sortField() === field) {
      // Toggle direction
      this.sortDirection.set(this.sortDirection() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortField.set(field);
      this.sortDirection.set('asc');
    }
  }

  onFiltroTextoInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filtroTexto.set(value);
  }

  limpiarFiltros(): void {
    this.filtroEstado.set('todos');
    this.filtroTexto.set('');
  }

  get tieneFiltrosActivos(): boolean {
    return this.filtroEstado() !== 'todos' ||
           this.filtroTexto() !== '';
  }

  exportarAExcel(): void {
    // Obtener los convenios actuales (respetando filtros)
    const conveniosAExportar = this.convenios();

    if (conveniosAExportar.length === 0) {
      this.notificationService.warning('No hay datos', 'No hay convenios para exportar');
      return;
    }

    // Preparar los datos para Excel
    const datosExcel = conveniosAExportar.map(convenio => ({
      'ID': convenio.id,
      'Entidad': convenio.entidad_regional.entidad.nombre,
      'RUT Entidad': convenio.entidad_regional.entidad.rut,
      'Región': convenio.entidad_regional.region.nombre,
      'Establecimiento': convenio.establecimiento.nombre,
      'Código Establecimiento': convenio.establecimiento.codigo,
      'Comuna': convenio.establecimiento.comuna.nombre,
      'Fecha Inicio': convenio.fecha_inicio,
      'Fecha Término': convenio.fecha_termino || 'Sin definir',
      'Estado': convenio.activo ? 'Activo' : 'Inactivo',
      'Vigente': this.estaVigente(convenio) ? 'Sí' : 'No',
      'Fecha Creación': convenio.created_at
    }));

    // Crear libro de trabajo
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(datosExcel);
    const workbook: XLSX.WorkBook = {
      Sheets: { 'Convenios': worksheet },
      SheetNames: ['Convenios']
    };

    // Ajustar anchos de columnas
    const maxWidth = 50;
    const wscols = [
      { wch: 36 }, // ID
      { wch: maxWidth }, // Entidad
      { wch: 15 }, // RUT Entidad
      { wch: 30 }, // Región
      { wch: maxWidth }, // Establecimiento
      { wch: 20 }, // Código Establecimiento
      { wch: 25 }, // Comuna
      { wch: 15 }, // Fecha Inicio
      { wch: 15 }, // Fecha Término
      { wch: 12 }, // Estado
      { wch: 10 }, // Vigente
      { wch: 20 }, // Fecha Creación
    ];
    worksheet['!cols'] = wscols;

    // Generar nombre de archivo con fecha
    const fecha = new Date().toISOString().split('T')[0];
    const filtrosActivos = this.tieneFiltrosActivos ? '_filtrado' : '';
    const nombreArchivo = `convenios${filtrosActivos}_${fecha}.xlsx`;

    // Descargar archivo
    XLSX.writeFile(workbook, nombreArchivo);
  }

  eliminarConvenio(id: string, entidadNombre: string, establecimientoNombre: string): void {
    if (!this.puedeEliminar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para eliminar convenios');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar el convenio entre ${entidadNombre} y ${establecimientoNombre}?`)) {
      this.convenioService.eliminarConvenio(id).subscribe({
        next: () => {
          this.notificationService.success('Convenio eliminado', `El convenio ha sido eliminado correctamente`);
          this.cargarConvenios();
        },
        error: () => {
          // El error interceptor ya muestra la notificación
        }
      });
    }
  }

  formatearFecha(fecha: string | null): string {
    if (!fecha) return 'Sin definir';
    const soloFecha = fecha.split('T')[0];
    const [year, month, day] = soloFecha.split('-');
    return `${day}-${month}-${year}`;
  }

  estaVigente(convenio: Convenio): boolean {
    if (!convenio.activo) return false;

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const fechaInicio = new Date(convenio.fecha_inicio);
    fechaInicio.setHours(0, 0, 0, 0);

    if (fechaInicio > hoy) return false;

    if (convenio.fecha_termino) {
      const fechaTermino = new Date(convenio.fecha_termino);
      fechaTermino.setHours(0, 0, 0, 0);
      return fechaTermino >= hoy;
    }

    return true;
  }
}
