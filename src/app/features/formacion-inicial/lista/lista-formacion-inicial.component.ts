import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { FormacionInicialService } from '../../../core/services/formacion-inicial.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { FormacionInicial } from '../../../core/models/formacion-inicial.model';

type SortField = 'titulo' | 'institucion' | 'anio_titulacion' | 'tipo_titulo';
type SortDirection = 'asc' | 'desc';

@Component({
  selector: 'app-lista-formacion-inicial',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-formacion-inicial.component.html',
  styleUrl: './lista-formacion-inicial.component.css'
})
export class ListaFormacionInicialComponent implements OnInit {
  private readonly formacionService = inject(FormacionInicialService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);

  // Datos originales
  formacionesOriginales = signal<FormacionInicial[]>([]);
  loading = signal(true);
  error = signal('');

  // ID del funcionario si estamos viendo la formación de un funcionario específico
  funcionarioId = signal<string | null>(null);

  // Filtros
  filtroTexto = signal<string>('');
  filtroTipoTitulo = signal<string>('todos');

  // Ordenamiento
  sortField = signal<SortField>('anio_titulacion');
  sortDirection = signal<SortDirection>('desc');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  // Computed: Lista filtrada y ordenada
  formaciones = computed(() => {
    let resultado = [...this.formacionesOriginales()];

    // Aplicar filtro de texto
    const texto = this.filtroTexto().toLowerCase().trim();
    if (texto) {
      resultado = resultado.filter(f =>
        f.titulo.toLowerCase().includes(texto) ||
        f.institucion.toLowerCase().includes(texto) ||
        f.funcionario.nombre.toLowerCase().includes(texto) ||
        f.funcionario.primer_apellido.toLowerCase().includes(texto) ||
        (f.especialidad && f.especialidad.toLowerCase().includes(texto))
      );
    }

    // Aplicar filtro de tipo de título
    if (this.filtroTipoTitulo() !== 'todos') {
      resultado = resultado.filter(f => f.tipo_titulo === this.filtroTipoTitulo());
    }

    // Aplicar ordenamiento
    const field = this.sortField();
    const direction = this.sortDirection();

    resultado.sort((a, b) => {
      let valueA: string | number;
      let valueB: string | number;

      switch (field) {
        case 'titulo':
          valueA = a.titulo.toLowerCase();
          valueB = b.titulo.toLowerCase();
          break;
        case 'institucion':
          valueA = a.institucion.toLowerCase();
          valueB = b.institucion.toLowerCase();
          break;
        case 'anio_titulacion':
          valueA = a.anio_titulacion;
          valueB = b.anio_titulacion;
          break;
        case 'tipo_titulo':
          valueA = a.tipo_titulo.toLowerCase();
          valueB = b.tipo_titulo.toLowerCase();
          break;
        default:
          valueA = a.anio_titulacion;
          valueB = b.anio_titulacion;
      }

      if (valueA < valueB) return direction === 'asc' ? -1 : 1;
      if (valueA > valueB) return direction === 'asc' ? 1 : -1;
      return 0;
    });

    return resultado;
  });

  // Computed: Opciones únicas para filtros
  tiposTituloUnicos = computed(() => {
    const tipos = new Set(this.formacionesOriginales().map(f => f.tipo_titulo));
    return Array.from(tipos).sort();
  });

  ngOnInit(): void {
    this.verificarPermisos();

    // Verificar si hay un funcionario_id en los params
    this.route.paramMap.subscribe(params => {
      const funcId = params.get('funcionario_id');
      if (funcId) {
        this.funcionarioId.set(funcId);
        this.cargarFormacionPorFuncionario(funcId);
      } else {
        this.cargarFormaciones();
      }
    });
  }

  private verificarPermisos(): void {
    this.puedeCrear.set(
      this.authService.hasAnyPermission(['formacion_inicial:crear', 'formacion_inicial:gestionar'])
    );
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['formacion_inicial:editar', 'formacion_inicial:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['formacion_inicial:eliminar', 'formacion_inicial:gestionar'])
    );
  }

  private cargarFormaciones(): void {
    this.loading.set(true);
    this.error.set('');

    this.formacionService.getFormacionInicial().subscribe({
      next: (data) => {
        this.formacionesOriginales.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar la formación inicial');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  private cargarFormacionPorFuncionario(funcionarioId: string): void {
    this.loading.set(true);
    this.error.set('');

    this.formacionService.getFormacionInicialPorFuncionario(funcionarioId).subscribe({
      next: (data) => {
        this.formacionesOriginales.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar la formación inicial del funcionario');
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
    this.filtroTipoTitulo.set('todos');
    this.filtroTexto.set('');
  }

  get tieneFiltrosActivos(): boolean {
    return this.filtroTipoTitulo() !== 'todos' ||
           this.filtroTexto() !== '';
  }

  getNombreCompleto(formacion: FormacionInicial): string {
    const f = formacion.funcionario;
    return `${f.nombre} ${f.primer_apellido} ${f.segundo_apellido || ''}`.trim();
  }

  eliminarFormacion(id: string, titulo: string): void {
    if (!this.puedeEliminar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para eliminar formación inicial');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar el título "${titulo}"?`)) {
      this.formacionService.eliminarFormacionInicial(id).subscribe({
        next: () => {
          this.notificationService.success('Formación eliminada', `El título "${titulo}" ha sido eliminado correctamente`);
          if (this.funcionarioId()) {
            this.cargarFormacionPorFuncionario(this.funcionarioId()!);
          } else {
            this.cargarFormaciones();
          }
        },
        error: (err) => {
          console.error('Error:', err);
        }
      });
    }
  }
}
