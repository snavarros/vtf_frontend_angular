import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { ReconocimientoOficialService } from '../../../core/services/reconocimiento-oficial.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { ReconocimientoOficial, EstadoReconocimiento } from '../../../core/models/reconocimiento-oficial.model';

type SortField = 'establecimiento' | 'fecha_solicitud' | 'estado';
type SortDirection = 'asc' | 'desc';

@Component({
  selector: 'app-lista-reconocimiento-oficial',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-reconocimiento-oficial.component.html',
  styleUrl: './lista-reconocimiento-oficial.component.css'
})
export class ListaReconocimientoOficialComponent implements OnInit {
  private readonly reconocimientoService = inject(ReconocimientoOficialService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);

  // Datos originales
  reconocimientosOriginales = signal<ReconocimientoOficial[]>([]);
  loading = signal(true);
  error = signal('');

  // Código del establecimiento si estamos viendo reconocimientos de un establecimiento específico
  establecimientoCodigo = signal<string | null>(null);

  // Filtros
  filtroTexto = signal<string>('');
  filtroEstado = signal<string>('todos');

  // Ordenamiento
  sortField = signal<SortField>('fecha_solicitud');
  sortDirection = signal<SortDirection>('desc');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeGestionar = signal(false);
  puedeEliminar = signal(false);

  // Computed: Lista filtrada y ordenada
  reconocimientos = computed(() => {
    let resultado = [...this.reconocimientosOriginales()];

    // Aplicar filtro de texto
    const texto = this.filtroTexto().toLowerCase().trim();
    if (texto) {
      resultado = resultado.filter(r =>
        r.establecimiento.nombre.toLowerCase().includes(texto) ||
        r.establecimiento.codigo.toLowerCase().includes(texto) ||
        (r.establecimiento.rbd && r.establecimiento.rbd.toLowerCase().includes(texto))
      );
    }

    // Aplicar filtro de estado
    if (this.filtroEstado() !== 'todos') {
      resultado = resultado.filter(r => r.estado === this.filtroEstado());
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
        case 'fecha_solicitud':
          valueA = a.fecha_solicitud;
          valueB = b.fecha_solicitud;
          break;
        case 'estado':
          valueA = a.estado.toLowerCase();
          valueB = b.estado.toLowerCase();
          break;
        default:
          valueA = a.fecha_solicitud;
          valueB = b.fecha_solicitud;
      }

      if (valueA < valueB) return direction === 'asc' ? -1 : 1;
      if (valueA > valueB) return direction === 'asc' ? 1 : -1;
      return 0;
    });

    return resultado;
  });

  // Computed: Estados únicos
  estadosUnicos = computed(() => {
    const estados = new Set(this.reconocimientosOriginales().map(r => r.estado));
    return Array.from(estados).sort();
  });

  ngOnInit(): void {
    this.verificarPermisos();

    // Verificar si hay un establecimiento_codigo en los params
    this.route.paramMap.subscribe(params => {
      const codigo = params.get('establecimiento_codigo');
      if (codigo) {
        this.establecimientoCodigo.set(codigo);
        this.cargarReconocimientosPorEstablecimiento(codigo);
      } else {
        this.cargarReconocimientos();
      }
    });
  }

  private verificarPermisos(): void {
    this.puedeCrear.set(
      this.authService.hasAnyPermission(['reconocimiento_oficial:crear', 'reconocimiento_oficial:gestionar'])
    );
    this.puedeGestionar.set(
      this.authService.hasAnyPermission(['reconocimiento_oficial:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['reconocimiento_oficial:eliminar', 'reconocimiento_oficial:gestionar'])
    );
  }

  private cargarReconocimientos(): void {
    this.loading.set(true);
    this.error.set('');

    this.reconocimientoService.getReconocimientos().subscribe({
      next: (data) => {
        this.reconocimientosOriginales.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar los reconocimientos oficiales');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  private cargarReconocimientosPorEstablecimiento(codigo: string): void {
    this.loading.set(true);
    this.error.set('');

    this.reconocimientoService.getReconocimientosPorEstablecimiento(codigo).subscribe({
      next: (data) => {
        this.reconocimientosOriginales.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar los reconocimientos del establecimiento');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  sortBy(field: SortField): void {
    if (this.sortField() === field) {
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
    return this.filtroEstado() !== 'todos' || this.filtroTexto() !== '';
  }

  getEstadoBadgeClass(estado: EstadoReconocimiento): string {
    switch (estado) {
      case 'Solicitado':
        return 'bg-yellow-100 text-yellow-800';
      case 'Aprobado':
        return 'bg-green-100 text-green-800';
      case 'Rechazado':
        return 'bg-red-100 text-red-800';
      case 'Revocado':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  eliminarReconocimiento(id: string, establecimiento: string): void {
    if (!this.puedeEliminar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para eliminar reconocimientos');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar el reconocimiento oficial de "${establecimiento}"?`)) {
      this.reconocimientoService.eliminarReconocimiento(id).subscribe({
        next: () => {
          this.notificationService.success('Reconocimiento eliminado', 'El reconocimiento ha sido eliminado correctamente');
          if (this.establecimientoCodigo()) {
            this.cargarReconocimientosPorEstablecimiento(this.establecimientoCodigo()!);
          } else {
            this.cargarReconocimientos();
          }
        },
        error: (err) => {
          console.error('Error:', err);
        }
      });
    }
  }
}
