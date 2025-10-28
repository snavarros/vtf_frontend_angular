import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EntidadService } from '../../../core/services/entidad.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Entidad } from '../../../core/models/entidad.model';
import * as XLSX from 'xlsx';

type SortField = 'rut' | 'nombre' | 'tipo' | 'comuna' | 'representante' | 'estado';
type SortDirection = 'asc' | 'desc';

@Component({
  selector: 'app-lista-entidades',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-entidades.component.html'
})
export class ListaEntidadesComponent implements OnInit {
  private readonly entidadService = inject(EntidadService);
  private readonly authService = inject(AuthService);

  // Datos originales
  entidadesOriginales = signal<Entidad[]>([]);
  loading = signal(true);
  error = signal('');

  // Filtros
  filtroEstado = signal<string>('todos');
  filtroTipo = signal<string>('todos');
  filtroTexto = signal<string>('');

  // Ordenamiento
  sortField = signal<SortField>('nombre');
  sortDirection = signal<SortDirection>('asc');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  // Computed: Lista filtrada y ordenada
  entidades = computed(() => {
    let resultado = [...this.entidadesOriginales()];

    // Aplicar filtro de texto
    const texto = this.filtroTexto().toLowerCase().trim();
    if (texto) {
      resultado = resultado.filter(ent =>
        ent.nombre.toLowerCase().includes(texto) ||
        ent.rut.toLowerCase().includes(texto) ||
        ent.nombre_representante.toLowerCase().includes(texto) ||
        ent.rut_representante.toLowerCase().includes(texto) ||
        ent.comuna.nombre.toLowerCase().includes(texto)
      );
    }

    // Aplicar filtro de estado
    if (this.filtroEstado() !== 'todos') {
      const estadoFiltro = this.filtroEstado() === 'activa';
      resultado = resultado.filter(ent => ent.activa === estadoFiltro);
    }

    // Aplicar filtro de tipo
    if (this.filtroTipo() !== 'todos') {
      resultado = resultado.filter(ent => ent.tipo === this.filtroTipo());
    }

    // Aplicar ordenamiento
    const field = this.sortField();
    const direction = this.sortDirection();

    resultado.sort((a, b) => {
      let valueA: string | boolean;
      let valueB: string | boolean;

      switch (field) {
        case 'rut':
          valueA = a.rut.toLowerCase();
          valueB = b.rut.toLowerCase();
          break;
        case 'nombre':
          valueA = a.nombre.toLowerCase();
          valueB = b.nombre.toLowerCase();
          break;
        case 'tipo':
          valueA = a.tipo.toLowerCase();
          valueB = b.tipo.toLowerCase();
          break;
        case 'comuna':
          valueA = a.comuna.nombre.toLowerCase();
          valueB = b.comuna.nombre.toLowerCase();
          break;
        case 'representante':
          valueA = a.nombre_representante.toLowerCase();
          valueB = b.nombre_representante.toLowerCase();
          break;
        case 'estado':
          valueA = a.activa;
          valueB = b.activa;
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
  tiposUnicos = computed(() => {
    const tipos = new Set(this.entidadesOriginales().map(e => e.tipo));
    return Array.from(tipos).sort();
  });

  ngOnInit(): void {
    this.verificarPermisos();
    this.cargarEntidades();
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

  private cargarEntidades(): void {
    this.loading.set(true);
    this.error.set('');

    this.entidadService.getEntidades().subscribe({
      next: (data) => {
        this.entidadesOriginales.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar las entidades');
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
    this.filtroTipo.set('todos');
    this.filtroTexto.set('');
  }

  get tieneFiltrosActivos(): boolean {
    return this.filtroEstado() !== 'todos' ||
           this.filtroTipo() !== 'todos' ||
           this.filtroTexto() !== '';
  }

  exportarAExcel(): void {
    // Obtener las entidades actuales (respetando filtros)
    const entidadesAExportar = this.entidades();

    if (entidadesAExportar.length === 0) {
      alert('No hay entidades para exportar');
      return;
    }

    // Preparar los datos para Excel
    const datosExcel = entidadesAExportar.map(ent => ({
      'ID': ent.id,
      'RUT': ent.rut,
      'Nombre': ent.nombre,
      'Tipo': this.getTipoLabel(ent.tipo),
      'Subtítulo': ent.subtitulo,
      'Comuna': ent.comuna.nombre,
      'Provincia': ent.comuna.provincia.nombre,
      'Región': ent.comuna.provincia.region.nombre,
      'Código Región': ent.comuna.provincia.region.codigo,
      'Representante': ent.nombre_representante,
      'RUT Representante': ent.rut_representante,
      'Emails Representante': ent.email_representante.join(', '),
      'Teléfonos Representante': ent.telefono_representante.join(', '),
      'Estado': ent.activa ? 'Activa' : 'Inactiva',
      'Fecha de Creación': ent.fecha_creacion
    }));

    // Crear libro de trabajo
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(datosExcel);
    const workbook: XLSX.WorkBook = {
      Sheets: { 'Entidades': worksheet },
      SheetNames: ['Entidades']
    };

    // Ajustar anchos de columnas
    const maxWidth = 50;
    const wscols = [
      { wch: 36 }, // ID
      { wch: 15 }, // RUT
      { wch: maxWidth }, // Nombre
      { wch: 25 }, // Tipo
      { wch: 12 }, // Subtítulo
      { wch: 25 }, // Comuna
      { wch: 25 }, // Provincia
      { wch: 30 }, // Región
      { wch: 12 }, // Código Región
      { wch: 30 }, // Representante
      { wch: 15 }, // RUT Representante
      { wch: maxWidth }, // Emails Representante
      { wch: maxWidth }, // Teléfonos Representante
      { wch: 12 }, // Estado
      { wch: 18 }, // Fecha de Creación
    ];
    worksheet['!cols'] = wscols;

    // Generar nombre de archivo con fecha
    const fecha = new Date().toISOString().split('T')[0];
    const filtrosActivos = this.tieneFiltrosActivos ? '_filtrado' : '';
    const nombreArchivo = `entidades${filtrosActivos}_${fecha}.xlsx`;

    // Descargar archivo
    XLSX.writeFile(workbook, nombreArchivo);
  }

  eliminarEntidad(id: string, nombre: string): void {
    if (!this.puedeEliminar()) {
      alert('No tienes permisos para eliminar entidades');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar la entidad "${nombre}"?`)) {
      this.entidadService.eliminarEntidad(id).subscribe({
        next: () => {
          this.cargarEntidades();
        },
        error: (err) => {
          alert('Error al eliminar la entidad');
          console.error('Error:', err);
        }
      });
    }
  }

  getTipoLabel(tipo: string): string {
    const labels: Record<string, string> = {
      'ONG': 'ONG',
      'Municipalidad': 'Municipalidad',
      'CorporacionMunicipal': 'Corporación Municipal',
      'UniversidadPrivada': 'Universidad Privada',
      'SLEP': 'SLEP',
      'UniversidadEstatal': 'Universidad Estatal'
    };
    return labels[tipo] || tipo;
  }
}
