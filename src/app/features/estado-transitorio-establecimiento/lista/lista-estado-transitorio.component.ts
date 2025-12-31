import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EstadoTransitorioEstablecimientoService } from '../../../core/services/estado-transitorio-establecimiento.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { EstadoTransitorioEstablecimiento, getTipoEstadoLabel } from '../../../core/models/estado-transitorio-establecimiento.model';

type SortField = 'establecimiento' | 'tipo_estado' | 'fecha_inicio' | 'fecha_fin' | 'alcance_tipo';
type SortDirection = 'asc' | 'desc';

@Component({
  selector: 'app-lista-estado-transitorio',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-estado-transitorio.component.html',
  styleUrl: './lista-estado-transitorio.component.css'
})
export class ListaEstadoTransitorioComponent implements OnInit {
  private readonly service = inject(EstadoTransitorioEstablecimientoService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  // Datos originales
  estadosOriginales = signal<EstadoTransitorioEstablecimiento[]>([]);
  loading = signal(true);
  error = signal('');

  // Filtros
  filtroEstado = signal<'activos' | 'todos'>('activos'); // Filtro para mostrar solo activos o histórico completo
  filtroTipoEstado = signal<string>('todos');
  filtroAlcance = signal<string>('todos');
  filtroTexto = signal<string>('');

  // Ordenamiento
  sortField = signal<SortField>('fecha_inicio');
  sortDirection = signal<SortDirection>('desc');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  // Computed: Lista filtrada y ordenada
  estados = computed(() => {
    let resultado = [...this.estadosOriginales()];

    // Aplicar filtro de texto
    const texto = this.filtroTexto().toLowerCase().trim();
    if (texto) {
      resultado = resultado.filter(est =>
        est.establecimiento.nombre.toLowerCase().includes(texto) ||
        est.establecimiento.codigo.toLowerCase().includes(texto) ||
        est.motivo.toLowerCase().includes(texto) ||
        est.etiquetas.some(e => e.toLowerCase().includes(texto))
      );
    }

    // Aplicar filtro de tipo de estado
    if (this.filtroTipoEstado() !== 'todos') {
      resultado = resultado.filter(est => est.tipo_estado === this.filtroTipoEstado());
    }

    // Aplicar filtro de alcance
    if (this.filtroAlcance() !== 'todos') {
      resultado = resultado.filter(est => est.alcance_tipo === this.filtroAlcance());
    }

    // Aplicar ordenamiento
    const field = this.sortField();
    const direction = this.sortDirection();

    resultado.sort((a, b) => {
      let valueA: string | number;
      let valueB: string | number;

      switch (field) {
        case 'establecimiento':
          valueA = a.establecimiento.nombre.toLowerCase();
          valueB = b.establecimiento.nombre.toLowerCase();
          break;
        case 'tipo_estado':
          valueA = a.tipo_estado.toLowerCase();
          valueB = b.tipo_estado.toLowerCase();
          break;
        case 'fecha_inicio':
          valueA = new Date(a.fecha_inicio).getTime();
          valueB = new Date(b.fecha_inicio).getTime();
          break;
        case 'fecha_fin':
          valueA = a.fecha_fin ? new Date(a.fecha_fin).getTime() : 0;
          valueB = b.fecha_fin ? new Date(b.fecha_fin).getTime() : 0;
          break;
        case 'alcance_tipo':
          valueA = a.alcance_tipo.toLowerCase();
          valueB = b.alcance_tipo.toLowerCase();
          break;
        default:
          valueA = new Date(a.fecha_inicio).getTime();
          valueB = new Date(b.fecha_inicio).getTime();
      }

      if (valueA < valueB) return direction === 'asc' ? -1 : 1;
      if (valueA > valueB) return direction === 'asc' ? 1 : -1;
      return 0;
    });

    return resultado;
  });

  // Computed: Opciones únicas para filtros
  tiposEstadoUnicos = computed(() => {
    const tipos = new Set(this.estadosOriginales().map(e => e.tipo_estado));
    return Array.from(tipos).sort();
  });

  ngOnInit(): void {
    this.verificarPermisos();
    this.cargarEstados();
  }

  private verificarPermisos(): void {
    this.puedeCrear.set(
      this.authService.hasAnyPermission(['estado_transitorio:crear', 'estado_transitorio:gestionar'])
    );
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['estado_transitorio:editar', 'estado_transitorio:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['estado_transitorio:eliminar', 'estado_transitorio:gestionar'])
    );
  }

  private cargarEstados(): void {
    this.loading.set(true);
    this.error.set('');

    // Seleccionar el servicio correcto según el filtro
    const observable = this.filtroEstado() === 'activos'
      ? this.service.listarEstadosActivos()
      : this.service.listarEstadosTransitorios();

    observable.subscribe({
      next: (data) => {
        this.estadosOriginales.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar los estados transitorios');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  cambiarFiltroEstado(filtro: 'activos' | 'todos'): void {
    this.filtroEstado.set(filtro);
    this.cargarEstados();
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
    this.filtroTipoEstado.set('todos');
    this.filtroAlcance.set('todos');
    this.filtroTexto.set('');
  }

  get tieneFiltrosActivos(): boolean {
    return this.filtroTipoEstado() !== 'todos' ||
           this.filtroAlcance() !== 'todos' ||
           this.filtroTexto() !== '';
  }

  getTipoEstadoLabel(tipoEstado: string): string {
    return getTipoEstadoLabel(tipoEstado as any);
  }

  formatearFecha(fecha: string | null): string {
    if (!fecha) return '-';
    const date = new Date(fecha);
    return date.toLocaleDateString('es-CL', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  }

  eliminarEstado(id: string, establecimientoNombre: string): void {
    if (!this.puedeEliminar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para eliminar estados transitorios');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar el estado transitorio del establecimiento "${establecimientoNombre}"?`)) {
      this.service.eliminarEstadoTransitorio(id).subscribe({
        next: () => {
          this.notificationService.success('Estado eliminado', `El estado transitorio ha sido eliminado correctamente`);
          this.cargarEstados();
        },
        error: (err) => {
          console.error('Error:', err);
        }
      });
    }
  }
}
