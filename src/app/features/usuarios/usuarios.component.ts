import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UsuarioService } from '../../core/services/usuario.service';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { NavbarComponent } from '../../core/components/navbar/navbar.component';
import { Usuario, RolDisponible, CrearUsuarioRequest, ActualizarUsuarioRequest } from '../../core/models/usuario.model';

type SortField = 'email' | 'nombre' | 'rut' | 'rol' | 'activo';
type SortDirection = 'asc' | 'desc';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  templateUrl: './usuarios.component.html'
})
export class UsuariosComponent implements OnInit {
  private readonly usuarioService = inject(UsuarioService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  // Datos originales
  usuariosOriginales = signal<Usuario[]>([]);
  rolesDisponibles = signal<RolDisponible[]>([]);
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

  // Modal
  modalAbierto = signal(false);
  modoEdicion = signal(false);
  usuarioEnEdicion = signal<Usuario | null>(null);

  // Formulario
  formulario = signal({
    rut: '',
    email: '',
    password: '',
    nombre: '',
    primer_apellido: '',
    segundo_apellido: '',
    telefono: '',
    rol_id: 0,
    region_id: null as number | null,
    programa_id: null as number | null,
    entidad_id: null as string | null,
    establecimiento_codigo: null as string | null,
    activo: true
  });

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
      let valueA: string | boolean;
      let valueB: string | boolean;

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
    this.cargarRoles();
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

  private cargarRoles(): void {
    this.usuarioService.getRoles().subscribe({
      next: (data) => {
        this.rolesDisponibles.set(data);
      },
      error: (err) => {
        console.error('Error al cargar roles:', err);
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

  abrirModalCrear(): void {
    if (!this.puedeCrear()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para crear usuarios');
      return;
    }

    this.modoEdicion.set(false);
    this.usuarioEnEdicion.set(null);
    this.resetearFormulario();
    this.modalAbierto.set(true);
  }

  abrirModalEditar(usuario: Usuario): void {
    if (!this.puedeEditar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para editar usuarios');
      return;
    }

    this.modoEdicion.set(true);
    this.usuarioEnEdicion.set(usuario);
    this.formulario.set({
      rut: usuario.rut,
      email: usuario.email,
      password: '',
      nombre: usuario.nombre,
      primer_apellido: usuario.primer_apellido,
      segundo_apellido: usuario.segundo_apellido || '',
      telefono: usuario.telefono,
      rol_id: usuario.rol.id,
      region_id: usuario.scope.region_id,
      programa_id: usuario.scope.programa_id,
      entidad_id: usuario.scope.entidad_id,
      establecimiento_codigo: usuario.scope.establecimiento_codigo,
      activo: usuario.activo
    });
    this.modalAbierto.set(true);
  }

  cerrarModal(): void {
    this.modalAbierto.set(false);
    this.resetearFormulario();
  }

  private resetearFormulario(): void {
    this.formulario.set({
      rut: '',
      email: '',
      password: '',
      nombre: '',
      primer_apellido: '',
      segundo_apellido: '',
      telefono: '',
      rol_id: 0,
      region_id: null,
      programa_id: null,
      entidad_id: null,
      establecimiento_codigo: null,
      activo: true
    });
  }

  guardarUsuario(): void {
    const form = this.formulario();

    // Validaciones básicas
    if (!form.rut || !form.email || !form.nombre || !form.primer_apellido || !form.telefono || !form.rol_id) {
      this.notificationService.warning('Datos incompletos', 'Por favor completa todos los campos obligatorios');
      return;
    }

    if (!this.modoEdicion() && !form.password) {
      this.notificationService.warning('Datos incompletos', 'La contraseña es obligatoria para crear un usuario');
      return;
    }

    if (this.modoEdicion()) {
      this.actualizarUsuario();
    } else {
      this.crearUsuario();
    }
  }

  private crearUsuario(): void {
    const form = this.formulario();
    const request: CrearUsuarioRequest = {
      rut: form.rut,
      email: form.email,
      password: form.password,
      nombre: form.nombre,
      primer_apellido: form.primer_apellido,
      segundo_apellido: form.segundo_apellido || null,
      telefono: form.telefono,
      rol_id: form.rol_id,
      region_id: form.region_id,
      programa_id: form.programa_id,
      entidad_id: form.entidad_id,
      establecimiento_codigo: form.establecimiento_codigo
    };

    this.usuarioService.crearUsuario(request).subscribe({
      next: (response) => {
        this.notificationService.success('Usuario creado', response.mensaje);
        this.cerrarModal();
        this.cargarUsuarios();
      },
      error: (err) => {
        console.error('Error al crear usuario:', err);
      }
    });
  }

  private actualizarUsuario(): void {
    const usuario = this.usuarioEnEdicion();
    if (!usuario) return;

    const form = this.formulario();
    const request: ActualizarUsuarioRequest = {
      rut: form.rut,
      email: form.email,
      password: form.password || null,
      nombre: form.nombre,
      primer_apellido: form.primer_apellido,
      segundo_apellido: form.segundo_apellido || null,
      telefono: form.telefono,
      rol_id: form.rol_id,
      region_id: form.region_id,
      programa_id: form.programa_id,
      entidad_id: form.entidad_id,
      establecimiento_codigo: form.establecimiento_codigo,
      activo: form.activo
    };

    this.usuarioService.actualizarUsuario(usuario.id, request).subscribe({
      next: () => {
        this.notificationService.success('Usuario actualizado', 'El usuario ha sido actualizado correctamente');
        this.cerrarModal();
        this.cargarUsuarios();
      },
      error: (err) => {
        console.error('Error al actualizar usuario:', err);
      }
    });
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
}
