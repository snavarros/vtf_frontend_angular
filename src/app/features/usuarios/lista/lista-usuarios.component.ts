import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UsuarioService } from '../../../core/services/usuario.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Usuario } from '../../../core/models/usuario.model';

type SortField = 'email' | 'nombre' | 'rut' | 'rol' | 'activo' | 'ultima_conexion';
type SortDirection = 'asc' | 'desc';

@Component({
  selector: 'app-lista-usuarios',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-usuarios.component.html'
})
export class ListaUsuariosComponent implements OnInit {
  private readonly usuarioService = inject(UsuarioService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  // Datos originales
  usuariosOriginales = signal<Usuario[]>([]);
  loading = signal(true);
  error = signal('');

  // Filtros
  filtroEstado = signal<string>('todos');
  filtroRol = signal<string>('todos');
  filtroTexto = signal<string>('');

  // Ordenamiento
  sortField = signal<SortField>('email');
  sortDirection = signal<SortDirection>('asc');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  // Computed: Lista filtrada y ordenada
  usuarios = computed(() => {
    let resultado = [...this.usuariosOriginales()];

    // Aplicar filtro de texto
    const texto = this.filtroTexto().toLowerCase().trim();
    if (texto) {
      resultado = resultado.filter(usr =>
        usr.email.toLowerCase().includes(texto) ||
        usr.nombre.toLowerCase().includes(texto) ||
        usr.primer_apellido.toLowerCase().includes(texto) ||
        usr.rut.toLowerCase().includes(texto) ||
        usr.rol.nombre.toLowerCase().includes(texto)
      );
    }

    // Aplicar filtro de estado
    if (this.filtroEstado() !== 'todos') {
      const activo = this.filtroEstado() === 'activo';
      resultado = resultado.filter(usr => usr.activo === activo);
    }

    // Aplicar filtro de rol
    if (this.filtroRol() !== 'todos') {
      resultado = resultado.filter(usr => usr.rol.nombre === this.filtroRol());
    }

    // Aplicar ordenamiento
    const field = this.sortField();
    const direction = this.sortDirection();

    resultado.sort((a, b) => {
      let valueA: string | boolean | number;
      let valueB: string | boolean | number;

      switch (field) {
        case 'email':
          valueA = a.email.toLowerCase();
          valueB = b.email.toLowerCase();
          break;
        case 'nombre':
          valueA = `${a.nombre} ${a.primer_apellido}`.toLowerCase();
          valueB = `${b.nombre} ${b.primer_apellido}`.toLowerCase();
          break;
        case 'rut':
          valueA = a.rut;
          valueB = b.rut;
          break;
        case 'rol':
          valueA = a.rol.nombre.toLowerCase();
          valueB = b.rol.nombre.toLowerCase();
          break;
        case 'activo':
          valueA = a.activo;
          valueB = b.activo;
          break;
        case 'ultima_conexion':
          // Para ordenar por última conexión, usar timestamp (null va al final)
          valueA = a.ultima_conexion ? new Date(a.ultima_conexion).getTime() : 0;
          valueB = b.ultima_conexion ? new Date(b.ultima_conexion).getTime() : 0;
          break;
        default:
          valueA = a.email.toLowerCase();
          valueB = b.email.toLowerCase();
      }

      if (valueA < valueB) return direction === 'asc' ? -1 : 1;
      if (valueA > valueB) return direction === 'asc' ? 1 : -1;
      return 0;
    });

    return resultado;
  });

  // Computed: Opciones únicas para filtros
  rolesUnicos = computed(() => {
    const roles = new Set(this.usuariosOriginales().map(u => u.rol.nombre));
    return Array.from(roles).sort();
  });

  ngOnInit(): void {
    this.verificarPermisos();
    this.cargarUsuarios();
  }

  private verificarPermisos(): void {
    this.puedeCrear.set(
      this.authService.hasAnyPermission(['usuario:crear', 'usuario:gestionar'])
    );
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['usuario:editar', 'usuario:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['usuario:eliminar', 'usuario:gestionar'])
    );
  }

  private cargarUsuarios(): void {
    this.loading.set(true);
    this.error.set('');

    this.usuarioService.getUsuarios().subscribe({
      next: (data) => {
        this.usuariosOriginales.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar los usuarios');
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
    this.filtroRol.set('todos');
    this.filtroTexto.set('');
  }

  get tieneFiltrosActivos(): boolean {
    return this.filtroEstado() !== 'todos' ||
           this.filtroRol() !== 'todos' ||
           this.filtroTexto() !== '';
  }

  eliminarUsuario(usuario: Usuario): void {
    if (!this.puedeEliminar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para eliminar usuarios');
      return;
    }

    const nombreCompleto = `${usuario.nombre} ${usuario.primer_apellido}`;
    if (confirm(`¿Estás seguro de eliminar al usuario "${nombreCompleto}"?`)) {
      this.usuarioService.eliminarUsuario(usuario.id).subscribe({
        next: () => {
          this.notificationService.success('Usuario eliminado', `El usuario "${nombreCompleto}" ha sido eliminado correctamente`);
          this.cargarUsuarios();
        },
        error: (err) => {
          console.error('Error al eliminar usuario:', err);
        }
      });
    }
  }

  volver(): void {
    window.history.back();
  }

  /**
   * Calcula los días transcurridos desde la última conexión
   */
  diasDesdeUltimaConexion(ultimaConexion: string | null): string {
    if (!ultimaConexion) {
      return 'Nunca';
    }

    const ahora = new Date();
    const fechaConexion = new Date(ultimaConexion);
    const diferenciaMilisegundos = ahora.getTime() - fechaConexion.getTime();
    const dias = Math.floor(diferenciaMilisegundos / (1000 * 60 * 60 * 24));

    if (dias === 0) {
      return 'Hoy';
    } else if (dias === 1) {
      return 'Hace 1 día';
    } else if (dias < 30) {
      return `Hace ${dias} días`;
    } else if (dias < 365) {
      const meses = Math.floor(dias / 30);
      return meses === 1 ? 'Hace 1 mes' : `Hace ${meses} meses`;
    } else {
      const años = Math.floor(dias / 365);
      return años === 1 ? 'Hace 1 año' : `Hace ${años} años`;
    }
  }
}
