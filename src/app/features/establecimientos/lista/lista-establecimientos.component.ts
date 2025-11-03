import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Establecimiento } from '../../../core/models/establecimiento.model';
import * as XLSX from 'xlsx';

type SortField = 'codigo' | 'nombre' | 'comuna' | 'modalidad' | 'estado' | 'dependencia';
type SortDirection = 'asc' | 'desc';

@Component({
  selector: 'app-lista-establecimientos',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-establecimientos.component.html',
  styleUrl: './lista-establecimientos.component.css'
})
export class ListaEstablecimientosComponent implements OnInit {
  private readonly establecimientoService = inject(EstablecimientoService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  // Datos originales
  establecimientosOriginales = signal<Establecimiento[]>([]);
  loading = signal(true);
  error = signal('');

  // Filtros
  filtroEstado = signal<string>('todos');
  filtroDependencia = signal<string>('todos');
  filtroTexto = signal<string>('');

  // Ordenamiento
  sortField = signal<SortField>('nombre');
  sortDirection = signal<SortDirection>('asc');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  // Computed: Lista filtrada y ordenada
  establecimientos = computed(() => {
    let resultado = [...this.establecimientosOriginales()];

    // Aplicar filtro de texto
    const texto = this.filtroTexto().toLowerCase().trim();
    if (texto) {
      resultado = resultado.filter(est =>
        est.nombre.toLowerCase().includes(texto) ||
        est.codigo.toLowerCase().includes(texto) ||
        est.comuna.nombre.toLowerCase().includes(texto) ||
        (est.rbd && est.rbd.toLowerCase().includes(texto))
      );
    }

    // Aplicar filtro de estado
    if (this.filtroEstado() !== 'todos') {
      resultado = resultado.filter(est => est.estado === this.filtroEstado());
    }

    // Aplicar filtro de dependencia
    if (this.filtroDependencia() !== 'todos') {
      resultado = resultado.filter(est => est.dependencia === this.filtroDependencia());
    }

    // Aplicar ordenamiento
    const field = this.sortField();
    const direction = this.sortDirection();

    resultado.sort((a, b) => {
      let valueA: string | number;
      let valueB: string | number;

      switch (field) {
        case 'codigo':
          valueA = a.codigo;
          valueB = b.codigo;
          break;
        case 'nombre':
          valueA = a.nombre.toLowerCase();
          valueB = b.nombre.toLowerCase();
          break;
        case 'comuna':
          valueA = a.comuna.nombre.toLowerCase();
          valueB = b.comuna.nombre.toLowerCase();
          break;
        case 'modalidad':
          valueA = a.modalidad.nombre.toLowerCase();
          valueB = b.modalidad.nombre.toLowerCase();
          break;
        case 'estado':
          valueA = a.estado.toLowerCase();
          valueB = b.estado.toLowerCase();
          break;
        case 'dependencia':
          valueA = a.dependencia.toLowerCase();
          valueB = b.dependencia.toLowerCase();
          break;
        default:
          valueA = a.nombre.toLowerCase();
          valueB = b.nombre.toLowerCase();
      }

      if (valueA < valueB) return direction === 'asc' ? -1 : 1;
      if (valueA > valueB) return direction === 'asc' ? 1 : -1;
      return 0;
    });

    return resultado;
  });

  // Computed: Opciones únicas para filtros
  estadosUnicos = computed(() => {
    const estados = new Set(this.establecimientosOriginales().map(e => e.estado));
    return Array.from(estados).sort();
  });

  dependenciasUnicas = computed(() => {
    const dependencias = new Set(this.establecimientosOriginales().map(e => e.dependencia));
    return Array.from(dependencias).sort();
  });

  ngOnInit(): void {
    this.verificarPermisos();
    this.cargarEstablecimientos();
  }

  private verificarPermisos(): void {
    this.puedeCrear.set(
      this.authService.hasAnyPermission(['establecimiento:crear', 'establecimiento:gestionar'])
    );
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['establecimiento:editar', 'establecimiento:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['establecimiento:eliminar', 'establecimiento:gestionar'])
    );
  }

  private cargarEstablecimientos(): void {
    this.loading.set(true);
    this.error.set('');

    this.establecimientoService.getEstablecimientos().subscribe({
      next: (data) => {
        this.establecimientosOriginales.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar los establecimientos');
        this.loading.set(false);
        console.error('Error:', err);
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
    this.filtroDependencia.set('todos');
    this.filtroTexto.set('');
  }

  get tieneFiltrosActivos(): boolean {
    return this.filtroEstado() !== 'todos' ||
           this.filtroDependencia() !== 'todos' ||
           this.filtroTexto() !== '';
  }

  exportarAExcel(): void {
    // Obtener los establecimientos actuales (respetando filtros)
    const establecimientosAExportar = this.establecimientos();

    if (establecimientosAExportar.length === 0) {
      this.notificationService.warning('No hay datos', 'No hay establecimientos para exportar');
      return;
    }

    // Preparar los datos para Excel
    const datosExcel = establecimientosAExportar.map(est => ({
      'Código': est.codigo,
      'RBD': est.rbd || '',
      'Nombre': est.nombre,
      'Dirección': est.direccion || '',
      'Número': est.direccion_numero || '',
      'Latitud': est.latitud || '',
      'Longitud': est.longitud || '',
      'Ruralidad': est.ruralidad,
      'Zona Extrema': est.zona_extrema ? 'Sí' : 'No',
      'Estado': est.estado,
      'Fecha Creación': est.fecha_creacion,
      'Fecha Apertura': est.fecha_apertura,
      'Teléfono': est.telefono || '',
      'Email': est.email || '',
      'Modalidad': est.modalidad.nombre,
      'Programa': est.modalidad.programa.nombre,
      'Comuna': est.comuna.nombre,
      'Provincia': est.comuna.provincia.nombre,
      'Región': est.comuna.provincia.region.nombre,
      'Código Región': est.comuna.provincia.region.codigo,
      'Dependencia': this.formatearDependencia(est.dependencia),
      'Jornada': est.jornada,
      'Administración': est.administracion,
      'Financiamiento': est.financiamiento,
      'Capacidad Atención': est.capacidad_atencion,
      'Capacidad Física': est.capacidad_fisica
    }));

    // Crear libro de trabajo
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(datosExcel);
    const workbook: XLSX.WorkBook = {
      Sheets: { 'Establecimientos': worksheet },
      SheetNames: ['Establecimientos']
    };

    // Ajustar anchos de columnas
    const maxWidth = 50;
    const wscols = [
      { wch: 12 }, // Código
      { wch: 12 }, // RBD
      { wch: maxWidth }, // Nombre
      { wch: maxWidth }, // Dirección
      { wch: 10 }, // Número
      { wch: 12 }, // Latitud
      { wch: 12 }, // Longitud
      { wch: 12 }, // Ruralidad
      { wch: 12 }, // Zona Extrema
      { wch: 12 }, // Estado
      { wch: 18 }, // Fecha Creación
      { wch: 18 }, // Fecha Apertura
      { wch: 15 }, // Teléfono
      { wch: 30 }, // Email
      { wch: 30 }, // Modalidad
      { wch: 30 }, // Programa
      { wch: 25 }, // Comuna
      { wch: 25 }, // Provincia
      { wch: 30 }, // Región
      { wch: 12 }, // Código Región
      { wch: 15 }, // Dependencia
      { wch: 15 }, // Jornada
      { wch: 15 }, // Administración
      { wch: 15 }, // Financiamiento
      { wch: 15 }, // Capacidad Atención
      { wch: 15 }, // Capacidad Física
    ];
    worksheet['!cols'] = wscols;

    // Generar nombre de archivo con fecha
    const fecha = new Date().toISOString().split('T')[0];
    const filtrosActivos = this.tieneFiltrosActivos ? '_filtrado' : '';
    const nombreArchivo = `establecimientos${filtrosActivos}_${fecha}.xlsx`;

    // Descargar archivo
    XLSX.writeFile(workbook, nombreArchivo);
  }

  formatearDependencia(dependencia: string): string {
    if (dependencia === 'OtrosPublicos') {
      return 'Otros Publicos';
    }
    return dependencia;
  }

  eliminarEstablecimiento(codigo: string, nombre: string): void {
    if (!this.puedeEliminar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para eliminar establecimientos');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar el establecimiento "${nombre}"?`)) {
      this.establecimientoService.eliminarEstablecimiento(codigo).subscribe({
        next: () => {
          this.notificationService.success('Establecimiento eliminado', `El establecimiento "${nombre}" ha sido eliminado correctamente`);
          this.cargarEstablecimientos();
        },
        error: (err) => {
          // El error interceptor ya muestra la notificación
          console.error('Error:', err);
        }
      });
    }
  }
}
