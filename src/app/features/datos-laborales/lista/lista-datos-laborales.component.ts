import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { DatosLaboralesService } from '../../../core/services/datos-laborales.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { DatosLaborales } from '../../../core/models/datos-laborales.model';

type SortField = 'funcionario' | 'funcion_principal' | 'total_horas' | 'remuneracion';
type SortDirection = 'asc' | 'desc';

@Component({
  selector: 'app-lista-datos-laborales',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-datos-laborales.component.html',
  styleUrl: './lista-datos-laborales.component.css'
})
export class ListaDatosLaboralesComponent implements OnInit {
  private readonly datosLaboralesService = inject(DatosLaboralesService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);

  // Datos originales
  datosLaboralesOriginales = signal<DatosLaborales[]>([]);
  loading = signal(true);
  error = signal('');

  // ID del funcionario si estamos viendo datos de un funcionario específico
  funcionarioId = signal<string | null>(null);

  // Filtros
  filtroTexto = signal<string>('');

  // Ordenamiento
  sortField = signal<SortField>('funcionario');
  sortDirection = signal<SortDirection>('asc');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  // Computed: Lista filtrada y ordenada
  datosLaborales = computed(() => {
    let resultado = [...this.datosLaboralesOriginales()];

    // Aplicar filtro de texto
    const texto = this.filtroTexto().toLowerCase().trim();
    if (texto) {
      resultado = resultado.filter(dl => {
        const nombreCompleto = `${dl.contrato.funcionario.nombre} ${dl.contrato.funcionario.primer_apellido} ${dl.contrato.funcionario.segundo_apellido || ''}`.trim();
        return dl.funcion_principal.toLowerCase().includes(texto) ||
          dl.acreditacion_brp.toLowerCase().includes(texto) ||
          nombreCompleto.toLowerCase().includes(texto) ||
          dl.contrato.funcionario.rut.toLowerCase().includes(texto) ||
          dl.contrato.establecimiento.nombre.toLowerCase().includes(texto);
      });
    }

    // Aplicar ordenamiento
    const field = this.sortField();
    const direction = this.sortDirection();

    resultado.sort((a, b) => {
      let valueA: string | number;
      let valueB: string | number;

      switch (field) {
        case 'funcionario':
          valueA = `${a.contrato.funcionario.nombre} ${a.contrato.funcionario.primer_apellido}`.toLowerCase();
          valueB = `${b.contrato.funcionario.nombre} ${b.contrato.funcionario.primer_apellido}`.toLowerCase();
          break;
        case 'funcion_principal':
          valueA = a.funcion_principal.toLowerCase();
          valueB = b.funcion_principal.toLowerCase();
          break;
        case 'total_horas':
          valueA = a.total_horas;
          valueB = b.total_horas;
          break;
        case 'remuneracion':
          valueA = a.remuneracion_promedio_ultimos_12_meses;
          valueB = b.remuneracion_promedio_ultimos_12_meses;
          break;
        default:
          valueA = `${a.contrato.funcionario.nombre} ${a.contrato.funcionario.primer_apellido}`.toLowerCase();
          valueB = `${b.contrato.funcionario.nombre} ${b.contrato.funcionario.primer_apellido}`.toLowerCase();
      }

      if (valueA < valueB) return direction === 'asc' ? -1 : 1;
      if (valueA > valueB) return direction === 'asc' ? 1 : -1;
      return 0;
    });

    return resultado;
  });

  ngOnInit(): void {
    this.verificarPermisos();

    // Verificar si hay un funcionario_id en los params
    this.route.paramMap.subscribe(params => {
      const funcId = params.get('funcionario_id');
      if (funcId) {
        this.funcionarioId.set(funcId);
        this.cargarDatosPorFuncionario(funcId);
      } else {
        this.cargarDatos();
      }
    });
  }

  private verificarPermisos(): void {
    this.puedeCrear.set(
      this.authService.hasAnyPermission(['datos_laborales:crear', 'datos_laborales:gestionar'])
    );
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['datos_laborales:editar', 'datos_laborales:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['datos_laborales:eliminar', 'datos_laborales:gestionar'])
    );
  }

  private cargarDatos(): void {
    this.loading.set(true);
    this.error.set('');

    this.datosLaboralesService.getDatosLaborales().subscribe({
      next: (data) => {
        this.datosLaboralesOriginales.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar los datos laborales');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  private cargarDatosPorFuncionario(funcionarioId: string): void {
    this.loading.set(true);
    this.error.set('');

    this.datosLaboralesService.getDatosLaboralesPorFuncionario(funcionarioId).subscribe({
      next: (data) => {
        this.datosLaboralesOriginales.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar los datos laborales del funcionario');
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
    this.filtroTexto.set('');
  }

  get tieneFiltrosActivos(): boolean {
    return this.filtroTexto() !== '';
  }

  formatearMoneda(valor: number): string {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP'
    }).format(valor);
  }

  getColorHoras(totalHoras: number): string {
    if (totalHoras > 44) return 'text-red-600';
    if (totalHoras === 44) return 'text-green-600';
    return 'text-gray-900';
  }

  eliminarDatos(datos: DatosLaborales): void {
    if (!this.puedeEliminar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para eliminar datos laborales');
      return;
    }

    const nombreCompleto = `${datos.contrato.funcionario.nombre} ${datos.contrato.funcionario.primer_apellido} ${datos.contrato.funcionario.segundo_apellido || ''}`.trim();
    if (confirm(`¿Estás seguro de eliminar los datos laborales de "${nombreCompleto}"?`)) {
      this.datosLaboralesService.eliminarDatosLaborales(datos.id).subscribe({
        next: () => {
          this.notificationService.success('Datos eliminados', 'Los datos laborales han sido eliminados correctamente');
          if (this.funcionarioId()) {
            this.cargarDatosPorFuncionario(this.funcionarioId()!);
          } else {
            this.cargarDatos();
          }
        },
        error: (err) => {
          console.error('Error:', err);
        }
      });
    }
  }
}
