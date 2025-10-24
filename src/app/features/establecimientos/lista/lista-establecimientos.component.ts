import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Establecimiento } from '../../../core/models/establecimiento.model';
import { EstablecimientoAutocomplete } from '../../../core/models/establecimiento-autocomplete.model';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';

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
  private readonly router = inject(Router);

  // Datos originales
  establecimientosOriginales = signal<Establecimiento[]>([]);
  loading = signal(true);
  error = signal('');

  // Autocomplete
  searchTerm = signal('');
  searchResults = signal<EstablecimientoAutocomplete[]>([]);
  showAutocomplete = signal(false);
  searchLoading = signal(false);
  private searchSubject = new Subject<string>();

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
    this.setupAutocomplete();
  }

  private setupAutocomplete(): void {
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(term => {
        if (term.trim().length < 2) {
          this.searchResults.set([]);
          this.showAutocomplete.set(false);
          return [];
        }
        this.searchLoading.set(true);
        return this.establecimientoService.buscarEstablecimientos(term, 10);
      })
    ).subscribe({
      next: (results) => {
        this.searchResults.set(results);
        this.showAutocomplete.set(results.length > 0);
        this.searchLoading.set(false);
      },
      error: (err) => {
        console.error('Error en búsqueda:', err);
        this.searchLoading.set(false);
        this.searchResults.set([]);
        this.showAutocomplete.set(false);
      }
    });
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm.set(value);
    this.searchSubject.next(value);
  }

  selectEstablecimiento(establecimiento: EstablecimientoAutocomplete): void {
    this.router.navigate(['/establecimientos', establecimiento.codigo]);
    this.searchTerm.set('');
    this.showAutocomplete.set(false);
    this.searchResults.set([]);
  }

  clearSearch(): void {
    this.searchTerm.set('');
    this.searchResults.set([]);
    this.showAutocomplete.set(false);
  }

  onSearchBlur(): void {
    // Delay to allow click on autocomplete item
    setTimeout(() => {
      this.showAutocomplete.set(false);
    }, 200);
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

  eliminarEstablecimiento(codigo: string, nombre: string): void {
    if (!this.puedeEliminar()) {
      alert('No tienes permisos para eliminar establecimientos');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar el establecimiento "${nombre}"?`)) {
      this.establecimientoService.eliminarEstablecimiento(codigo).subscribe({
        next: () => {
          this.cargarEstablecimientos();
        },
        error: (err) => {
          alert('Error al eliminar el establecimiento');
          console.error('Error:', err);
        }
      });
    }
  }
}
