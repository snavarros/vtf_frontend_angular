import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { UsuarioService } from '../../../core/services/usuario.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { RolDisponible } from '../../../core/models/usuario.model';

@Component({
  selector: 'app-crear-usuario',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './crear-usuario.component.html'
})
export class CrearUsuarioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly usuarioService = inject(UsuarioService);
  private readonly notificationService = inject(NotificationService);

  formulario!: FormGroup;
  loading = signal(false);
  rolesDisponibles = signal<RolDisponible[]>([]);

  ngOnInit(): void {
    this.inicializarFormulario();
    this.cargarRoles();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      rut: ['', [Validators.required, Validators.maxLength(12)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      primer_apellido: ['', [Validators.required, Validators.maxLength(100)]],
      segundo_apellido: ['', [Validators.maxLength(100)]],
      telefono: ['', [Validators.required, Validators.maxLength(20)]],
      rol_id: ['', [Validators.required]],
      region_id: [null],
      programa_id: [null],
      entidad_id: [null],
      establecimiento_codigo: [null]
    });
  }

  private cargarRoles(): void {
    this.usuarioService.getRoles().subscribe({
      next: (roles) => {
        this.rolesDisponibles.set(roles);
      },
      error: (err) => {
        console.error('Error al cargar roles:', err);
        this.notificationService.error('Error', 'No se pudieron cargar los roles');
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

    this.loading.set(true);

    const formValue = this.formulario.value;
    const request = {
      ...formValue,
      segundo_apellido: formValue.segundo_apellido || null
    };

    this.usuarioService.crearUsuario(request).subscribe({
      next: (response) => {
        this.notificationService.success('Usuario creado', response.mensaje);
        this.router.navigate(['/usuarios']);
      },
      error: (err) => {
        this.loading.set(false);
        console.error('Error al crear usuario:', err);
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
