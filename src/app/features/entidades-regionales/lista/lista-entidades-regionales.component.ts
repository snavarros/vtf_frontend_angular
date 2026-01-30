import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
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
  imports: [CommonModule, RouterLink, NavbarComponent, FormsModule],
  templateUrl: './lista-entidades-regionales.component.html',
  styleUrl: './lista-entidades-regionales.component.css'
})
export class ListaEntidadesRegionalesComponent implements OnInit {
  private readonly entidadService = inject(EntidadService);
  private readonly authService = inject(AuthService);

  // Datos
  entidadesRegionales = signal<EntidadRegional[]>([]);
  loading = signal(true);
  error = signal('');

  // Filtros (para backend)
  filtroActiva = signal<boolean | null>(true); // Inicialmente solo activas
  filtroTexto = signal<string>(''); // Filtro local adicional

  // Paginación
  currentPage = signal<number>(1);
  limit = signal<number>(15);
  total = signal<number>(0);

  // Ordenamiento local
  sortField = signal<SortField>('entidad');
  sortDirection = signal<SortDirection>('asc');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  // Computed: Total de páginas
  totalPages = computed(() => Math.ceil(this.total() / this.limit()));

  // Computed: Información de registros mostrados
  registrosInfo = computed(() => {
    const inicio = this.total() > 0 ? (this.currentPage() - 1) * this.limit() + 1 : 0;
    const fin = Math.min(this.currentPage() * this.limit(), this.total());
    return { inicio, fin, total: this.total() };
  });

  // Computed: Lista filtrada localmente (por texto) y ordenada
  entidadesRegionalesFiltradas = computed(() => {
    let resultado = [...this.entidadesRegionales()];

    // Aplicar filtro de texto local
    const texto = this.filtroTexto().toLowerCase().trim();
    if (texto) {
      resultado = resultado.filter(er =>
        er.entidad.nombre.toLowerCase().includes(texto) ||
        er.entidad.tipo.toLowerCase().includes(texto) ||
        er.region.nombre.toLowerCase().includes(texto) ||
        er.entidad.rut.toLowerCase().includes(texto)
      );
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

    const filtros: any = {
      limit: this.limit(),
      offset: (this.currentPage() - 1) * this.limit()
    };

    if (this.filtroActiva() !== null) {
      filtros.activa = this.filtroActiva();
    }

    this.entidadService.getEntidadesRegionales(filtros).subscribe({
      next: (response) => {
        this.entidadesRegionales.set(response.data);
        this.total.set(response.total);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar las entidades regionales');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  // Métodos para filtros
  onFiltroActivaChange(value: string): void {
    if (value === '') {
      this.filtroActiva.set(null);
    } else {
      this.filtroActiva.set(value === 'true');
    }
    this.currentPage.set(1);
    this.cargarEntidadesRegionales();
  }

  onFiltroTextoInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filtroTexto.set(value);
  }

  limpiarFiltros(): void {
    this.filtroActiva.set(null);
    this.filtroTexto.set('');
    this.currentPage.set(1);
    this.cargarEntidadesRegionales();
  }

  get tieneFiltrosActivos(): boolean {
    return this.filtroActiva() !== null ||
           this.filtroTexto() !== '';
  }

  // Métodos de ordenamiento
  sortBy(field: SortField): void {
    if (this.sortField() === field) {
      this.sortDirection.set(this.sortDirection() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortField.set(field);
      this.sortDirection.set('asc');
    }
  }

  // Métodos de paginación
  goToPage(page: number): void {
    if (page < 1 || page === this.currentPage()) {
      return;
    }
    this.currentPage.set(page);
    this.cargarEntidadesRegionales();
  }

  nextPage(): void {
    if (this.entidadesRegionales().length === this.limit()) {
      this.currentPage.set(this.currentPage() + 1);
      this.cargarEntidadesRegionales();
    }
  }

  prevPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.set(this.currentPage() - 1);
      this.cargarEntidadesRegionales();
    }
  }

  firstPage(): void {
    if (this.currentPage() !== 1) {
      this.currentPage.set(1);
      this.cargarEntidadesRegionales();
    }
  }

  changeLimit(event: Event): void {
    const newLimit = parseInt((event.target as HTMLSelectElement).value, 10);
    this.limit.set(newLimit);
    this.currentPage.set(1);
    this.cargarEntidadesRegionales();
  }

  exportarAExcel(): void {
    const entidadesAExportar = this.entidadesRegionalesFiltradas();

    if (entidadesAExportar.length === 0) {
      alert('No hay entidades regionales para exportar');
      return;
    }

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

    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(datosExcel);
    const workbook: XLSX.WorkBook = {
      Sheets: { 'Entidades Regionales': worksheet },
      SheetNames: ['Entidades Regionales']
    };

    const maxWidth = 50;
    const wscols = [
      { wch: 36 }, { wch: maxWidth }, { wch: 15 }, { wch: 25 }, { wch: 12 },
      { wch: 25 }, { wch: 25 }, { wch: 30 }, { wch: 30 }, { wch: 15 },
      { wch: maxWidth }, { wch: maxWidth }, { wch: 30 }, { wch: 12 }, { wch: 15 },
      { wch: 15 }, { wch: 15 }, { wch: 12 }, { wch: 15 }
    ];
    worksheet['!cols'] = wscols;

    const fecha = new Date().toISOString().split('T')[0];
    const filtrosActivos = this.tieneFiltrosActivos ? '_filtrado' : '';
    const nombreArchivo = `entidades_regionales${filtrosActivos}_${fecha}.xlsx`;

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
