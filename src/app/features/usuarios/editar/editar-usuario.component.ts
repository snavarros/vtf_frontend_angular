import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { UsuarioService } from '../../../core/services/usuario.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { RolDisponible } from '../../../core/models/usuario.model';

@Component({
  selector: 'app-editar-usuario',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './editar-usuario.component.html'
})
export class EditarUsuarioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly usuarioService = inject(UsuarioService);
  private readonly notificationService = inject(NotificationService);

  formulario!: FormGroup;
  loading = signal(true);
  saving = signal(false);
  rolesDisponibles = signal<RolDisponible[]>([]);
  usuarioId = '';

  ngOnInit(): void {
    this.usuarioId = this.route.snapshot.paramMap.get('id') || '';
    this.inicializarFormulario();
    this.cargarDatos();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      rut: ['', [Validators.required, Validators.maxLength(12)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.minLength(8)]],
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      primer_apellido: ['', [Validators.required, Validators.maxLength(100)]],
      segundo_apellido: ['', [Validators.maxLength(100)]],
      telefono: ['', [Validators.required, Validators.maxLength(20)]],
      rol_id: ['', [Validators.required]],
      region_id: [null],
      programa_id: [null],
      entidad_id: [null],
      establecimiento_codigo: [null],
      activo: [true, [Validators.required]]
    });
  }

  private cargarDatos(): void {
    // Cargar roles
    this.usuarioService.getRoles().subscribe({
      next: (data) => this.rolesDisponibles.set(data),
      error: (err) => console.error('Error al cargar roles:', err)
    });

    // Cargar usuario
    this.usuarioService.getUsuario(this.usuarioId).subscribe({
      next: (usuario) => {
        this.formulario.patchValue({
          rut: usuario.rut,
          email: usuario.email,
          nombre: usuario.nombre,
          primer_apellido: usuario.primer_apellido,
          segundo_apellido: usuario.segundo_apellido,
          telefono: usuario.telefono,
          rol_id: usuario.rol.id,
          region_id: usuario.scope.region_id,
          programa_id: usuario.scope.programa_id,
          entidad_id: usuario.scope.entidad_id,
          establecimiento_codigo: usuario.scope.establecimiento_codigo,
          activo: usuario.activo
        });
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error al cargar usuario:', err);
        this.notificationService.error('Error', 'No se pudo cargar el usuario');
        this.router.navigate(['/usuarios']);
      }
    });
  }

  guardar(): void {
    if (this.formulario.invalid) {
      Object.keys(this.formulario.controls).forEach(key => {
        this.formulario.get(key)?.markAsTouched();
      });
      this.notificationService.warning('Formulario inválido', 'Por favor completa todos los campos obligatorios');
      return;
    }

    this.saving.set(true);

    const formValue = this.formulario.value;
    const request = {
      ...formValue,
      segundo_apellido: formValue.segundo_apellido || null,
      password: formValue.password || null
    };

    this.usuarioService.actualizarUsuario(this.usuarioId, request).subscribe({
      next: () => {
        this.notificationService.success('Usuario actualizado', 'El usuario ha sido actualizado correctamente');
        this.router.navigate(['/usuarios']);
      },
      error: (err) => {
        this.saving.set(false);
        console.error('Error al actualizar usuario:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/usuarios']);
  }

  hasError(field: string): boolean {
    const control = this.formulario.get(field);
    return !!(control && control.invalid && control.touched);
  }

  getErrorMessage(field: string): string {
    const control = this.formulario.get(field);
    if (!control || !control.errors) return '';

    if (control.errors['required']) return 'Este campo es obligatorio';
    if (control.errors['email']) return 'Email inválido';
    if (control.errors['minlength']) {
      const minLength = control.errors['minlength'].requiredLength;
      return `Mínimo ${minLength} caracteres`;
    }
    if (control.errors['maxlength']) {
      const maxLength = control.errors['maxlength'].requiredLength;
      return `Máximo ${maxLength} caracteres`;
    }

    return 'Campo inválido';
  }
}
