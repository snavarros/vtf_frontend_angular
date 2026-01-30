import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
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
  imports: [CommonModule, RouterLink, NavbarComponent, FormsModule],
  templateUrl: './lista-entidades.component.html'
})
export class ListaEntidadesComponent implements OnInit {
  private readonly entidadService = inject(EntidadService);
  private readonly authService = inject(AuthService);

  // Datos
  entidades = signal<Entidad[]>([]);
  loading = signal(true);
  error = signal('');

  // Filtros (para backend)
  filtroActiva = signal<boolean | null>(true); // Inicialmente solo activas
  filtroTipo = signal<string>('');
  filtroTexto = signal<string>(''); // Filtro local adicional

  // Paginación
  currentPage = signal<number>(1);
  limit = signal<number>(15);
  total = signal<number>(0);

  // Opciones de tipos
  opcionesTipo = [
    { value: '', label: 'Todos' },
    { value: 'Municipalidad', label: 'Municipalidad' },
    { value: 'CorporacionMunicipal', label: 'Corporación Municipal' },
    { value: 'ONG', label: 'ONG' },
    { value: 'SLEP', label: 'SLEP' },
    { value: 'UniversidadPrivada', label: 'Universidad Privada' },
    { value: 'UniversidadEstatal', label: 'Universidad Estatal' }
  ];

  // Ordenamiento local
  sortField = signal<SortField>('nombre');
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
  entidadesFiltradas = computed(() => {
    let resultado = [...this.entidades()];

    // Aplicar filtro de texto local
    const texto = this.filtroTexto().toLowerCase().trim();
    if (texto) {
      resultado = resultado.filter(ent =>
        ent.nombre.toLowerCase().includes(texto) ||
        ent.rut.toLowerCase().includes(texto) ||
        ent.nombre_representante.toLowerCase().includes(texto) ||
        ent.comuna.nombre.toLowerCase().includes(texto)
      );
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

    const filtros: any = {
      limit: this.limit(),
      offset: (this.currentPage() - 1) * this.limit()
    };

    if (this.filtroActiva() !== null) {
      filtros.activa = this.filtroActiva();
    }
    if (this.filtroTipo()) {
      filtros.tipo = this.filtroTipo();
    }

    this.entidadService.getEntidades(filtros).subscribe({
      next: (response) => {
        this.entidades.set(response.data);
        this.total.set(response.total);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar las entidades');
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
    this.cargarEntidades();
  }

  onFiltroTipoChange(tipo: string): void {
    this.filtroTipo.set(tipo);
    this.currentPage.set(1);
    this.cargarEntidades();
  }

  onFiltroTextoInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filtroTexto.set(value);
  }

  limpiarFiltros(): void {
    this.filtroActiva.set(null);
    this.filtroTipo.set('');
    this.filtroTexto.set('');
    this.currentPage.set(1);
    this.cargarEntidades();
  }

  get tieneFiltrosActivos(): boolean {
    return this.filtroActiva() !== null ||
           this.filtroTipo() !== '' ||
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
    this.cargarEntidades();
  }

  nextPage(): void {
    if (this.entidades().length === this.limit()) {
      this.currentPage.set(this.currentPage() + 1);
      this.cargarEntidades();
    }
  }

  prevPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.set(this.currentPage() - 1);
      this.cargarEntidades();
    }
  }

  firstPage(): void {
    if (this.currentPage() !== 1) {
      this.currentPage.set(1);
      this.cargarEntidades();
    }
  }

  changeLimit(event: Event): void {
    const newLimit = parseInt((event.target as HTMLSelectElement).value, 10);
    this.limit.set(newLimit);
    this.currentPage.set(1);
    this.cargarEntidades();
  }

  // Exportar a Excel
  exportarAExcel(): void {
    const entidadesAExportar = this.entidadesFiltradas();

    if (entidadesAExportar.length === 0) {
      alert('No hay entidades para exportar');
      return;
    }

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

    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(datosExcel);
    const workbook: XLSX.WorkBook = {
      Sheets: { 'Entidades': worksheet },
      SheetNames: ['Entidades']
    };

    const maxWidth = 50;
    const wscols = [
      { wch: 36 }, { wch: 15 }, { wch: maxWidth }, { wch: 25 }, { wch: 12 },
      { wch: 25 }, { wch: 25 }, { wch: 30 }, { wch: 12 }, { wch: 30 },
      { wch: 15 }, { wch: maxWidth }, { wch: maxWidth }, { wch: 12 }, { wch: 18 }
    ];
    worksheet['!cols'] = wscols;

    const fecha = new Date().toISOString().split('T')[0];
    const filtrosActivos = this.tieneFiltrosActivos ? '_filtrado' : '';
    const nombreArchivo = `entidades${filtrosActivos}_${fecha}.xlsx`;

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
