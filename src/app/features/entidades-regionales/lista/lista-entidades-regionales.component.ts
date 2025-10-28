import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EntidadService } from '../../../core/services/entidad.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { EntidadRegional } from '../../../core/models/entidad.model';
import * as XLSX from 'xlsx';

type SortField = 'entidad' | 'region' | 'tipo' | 'fecha_inicio' | 'fecha_termino' | 'estado';
type SortDirection = 'asc' | 'desc';

@Component({
  selector: 'app-lista-entidades-regionales',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-entidades-regionales.component.html',
  styleUrl: './lista-entidades-regionales.component.css'
})
export class ListaEntidadesRegionalesComponent implements OnInit {
  private readonly entidadService = inject(EntidadService);
  private readonly authService = inject(AuthService);

  // Datos originales
  entidadesRegionalesOriginales = signal<EntidadRegional[]>([]);
  loading = signal(true);
  error = signal('');

  // Filtros
  filtroEstado = signal<string>('todos');
  filtroRegion = signal<string>('todos');
  filtroTipo = signal<string>('todos');
  filtroTexto = signal<string>('');

  // Ordenamiento
  sortField = signal<SortField>('entidad');
  sortDirection = signal<SortDirection>('asc');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  // Computed: Lista filtrada y ordenada
  entidadesRegionales = computed(() => {
    let resultado = [...this.entidadesRegionalesOriginales()];

    // Aplicar filtro de texto
    const texto = this.filtroTexto().toLowerCase().trim();
    if (texto) {
      resultado = resultado.filter(er =>
        er.entidad.nombre.toLowerCase().includes(texto) ||
        er.entidad.tipo.toLowerCase().includes(texto) ||
        er.region.nombre.toLowerCase().includes(texto) ||
        er.entidad.rut.toLowerCase().includes(texto)
      );
    }

    // Aplicar filtro de estado
    if (this.filtroEstado() !== 'todos') {
      const estadoFiltro = this.filtroEstado() === 'activa';
      resultado = resultado.filter(er => er.activa === estadoFiltro);
    }

    // Aplicar filtro de región
    if (this.filtroRegion() !== 'todos') {
      resultado = resultado.filter(er => er.region.nombre === this.filtroRegion());
    }

    // Aplicar filtro de tipo de entidad
    if (this.filtroTipo() !== 'todos') {
      resultado = resultado.filter(er => er.entidad.tipo === this.filtroTipo());
    }

    // Aplicar ordenamiento
    const field = this.sortField();
    const direction = this.sortDirection();

    resultado.sort((a, b) => {
      let valueA: string | boolean;
      let valueB: string | boolean;

      switch (field) {
        case 'entidad':
          valueA = a.entidad.nombre.toLowerCase();
          valueB = b.entidad.nombre.toLowerCase();
          break;
        case 'region':
          valueA = a.region.nombre.toLowerCase();
          valueB = b.region.nombre.toLowerCase();
          break;
        case 'tipo':
          valueA = a.entidad.tipo.toLowerCase();
          valueB = b.entidad.tipo.toLowerCase();
          break;
        case 'fecha_inicio':
          valueA = a.fecha_inicio;
          valueB = b.fecha_inicio;
          break;
        case 'fecha_termino':
          valueA = a.fecha_termino || '';
          valueB = b.fecha_termino || '';
          break;
        case 'estado':
          valueA = a.activa;
          valueB = b.activa;
          break;
        default:
          valueA = a.entidad.nombre.toLowerCase();
          valueB = b.entidad.nombre.toLowerCase();
      }

      if (valueA < valueB) return direction === 'asc' ? -1 : 1;
      if (valueA > valueB) return direction === 'asc' ? 1 : -1;
      return 0;
    });

    return resultado;
  });

  // Computed: Opciones únicas para filtros
  regionesUnicas = computed(() => {
    const regiones = new Set(this.entidadesRegionalesOriginales().map(er => er.region.nombre));
    return Array.from(regiones).sort();
  });

  tiposUnicos = computed(() => {
    const tipos = new Set(this.entidadesRegionalesOriginales().map(er => er.entidad.tipo));
    return Array.from(tipos).sort();
  });

  ngOnInit(): void {
    this.verificarPermisos();
    this.cargarEntidadesRegionales();
  }

  private verificarPermisos(): void {
    this.puedeCrear.set(
      this.authService.hasAnyPermission(['entidad:crear', 'entidad:gestionar'])
    );
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['entidad:editar', 'entidad:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['entidad:eliminar', 'entidad:gestionar'])
    );
  }

  private cargarEntidadesRegionales(): void {
    this.loading.set(true);
    this.error.set('');

    this.entidadService.getEntidadesRegionales().subscribe({
      next: (data) => {
        this.entidadesRegionalesOriginales.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar las entidades regionales');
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
    this.filtroRegion.set('todos');
    this.filtroTipo.set('todos');
    this.filtroTexto.set('');
  }

  get tieneFiltrosActivos(): boolean {
    return this.filtroEstado() !== 'todos' ||
           this.filtroRegion() !== 'todos' ||
           this.filtroTipo() !== 'todos' ||
           this.filtroTexto() !== '';
  }

  exportarAExcel(): void {
    // Obtener las entidades regionales actuales (respetando filtros)
    const entidadesAExportar = this.entidadesRegionales();

    if (entidadesAExportar.length === 0) {
      alert('No hay entidades regionales para exportar');
      return;
    }

    // Preparar los datos para Excel
    const datosExcel = entidadesAExportar.map(er => ({
      'ID': er.id,
      'Entidad': er.entidad.nombre,
      'RUT Entidad': er.entidad.rut,
      'Tipo': er.entidad.tipo,
      'Subtitulo': er.entidad.subtitulo,
      'Comuna': er.entidad.comuna.nombre,
      'Provincia': er.entidad.comuna.provincia.nombre,
      'Región de Entidad': er.entidad.comuna.provincia.region.nombre,
      'Representante': er.entidad.nombre_representante,
      'RUT Representante': er.entidad.rut_representante,
      'Emails Representante': er.entidad.email_representante.join(', '),
      'Teléfonos Representante': er.entidad.telefono_representante.join(', '),
      'Región de Operación': er.region.nombre,
      'Código Región': er.region.codigo,
      'Abreviación Región': er.region.abreviacion,
      'Fecha Inicio': er.fecha_inicio,
      'Fecha Término': er.fecha_termino || 'Sin fecha',
      'Estado': er.activa ? 'Activa' : 'Inactiva',
      'Entidad Activa': er.entidad.activa ? 'Activa' : 'Inactiva'
    }));

    // Crear libro de trabajo
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(datosExcel);
    const workbook: XLSX.WorkBook = {
      Sheets: { 'Entidades Regionales': worksheet },
      SheetNames: ['Entidades Regionales']
    };

    // Ajustar anchos de columnas
    const maxWidth = 50;
    const wscols = [
      { wch: 36 }, // ID
      { wch: maxWidth }, // Entidad
      { wch: 15 }, // RUT Entidad
      { wch: 25 }, // Tipo
      { wch: 12 }, // Subtitulo
      { wch: 25 }, // Comuna
      { wch: 25 }, // Provincia
      { wch: 30 }, // Región de Entidad
      { wch: 30 }, // Representante
      { wch: 15 }, // RUT Representante
      { wch: maxWidth }, // Emails Representante
      { wch: maxWidth }, // Teléfonos Representante
      { wch: 30 }, // Región de Operación
      { wch: 12 }, // Código Región
      { wch: 15 }, // Abreviación Región
      { wch: 15 }, // Fecha Inicio
      { wch: 15 }, // Fecha Término
      { wch: 12 }, // Estado
      { wch: 15 }, // Entidad Activa
    ];
    worksheet['!cols'] = wscols;

    // Generar nombre de archivo con fecha
    const fecha = new Date().toISOString().split('T')[0];
    const filtrosActivos = this.tieneFiltrosActivos ? '_filtrado' : '';
    const nombreArchivo = `entidades_regionales${filtrosActivos}_${fecha}.xlsx`;

    // Descargar archivo
    XLSX.writeFile(workbook, nombreArchivo);
  }

  eliminarEntidadRegional(id: string, entidadNombre: string, regionNombre: string): void {
    if (!this.puedeEliminar()) {
      alert('No tienes permisos para eliminar entidades regionales');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar la relación "${entidadNombre}" - "${regionNombre}"?`)) {
      this.entidadService.eliminarEntidadRegional(id).subscribe({
        next: () => {
          this.cargarEntidadesRegionales();
        },
        error: (err) => {
          alert('Error al eliminar la entidad regional');
          console.error('Error:', err);
        }
      });
    }
  }
}
