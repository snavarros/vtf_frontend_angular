import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { GrupoService } from '../../../core/services/grupo.service';
import { NivelService } from '../../../core/services/nivel.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Grupo } from '../../../core/models/grupo.model';
import { Nivel } from '../../../core/models/nivel.model';

@Component({
  selector: 'app-editar-grupo',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NavbarComponent],
  templateUrl: './editar-grupo.component.html'
})
export class EditarGrupoComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly fb = inject(FormBuilder);
  private readonly grupoService = inject(GrupoService);
  private readonly nivelService = inject(NivelService);
  private readonly notificationService = inject(NotificationService);

  formulario!: FormGroup;
  grupo = signal<Grupo | null>(null);
  niveles = signal<Nivel[]>([]);
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  grupoId = 0;

  ngOnInit(): void {
    this.grupoId = Number(this.route.snapshot.paramMap.get('id') || '0');
    this.inicializarFormulario();
    this.cargarNiveles();
    this.cargarGrupo();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      correl_grupo: ['', [Validators.required, Validators.min(1)]],
      nivel_id: ['', [Validators.required]],
      capacidad_atencion: ['', [Validators.required, Validators.min(0)]],
      capacidad_fisica: ['', [Validators.required, Validators.min(0)]]
    });
  }

  private cargarNiveles(): void {
    this.nivelService.getNiveles().subscribe({
      next: (data) => {
        this.niveles.set(data);
      },
      error: (err) => {
        console.error('Error al cargar niveles:', err);
      }
    });
  }

  private cargarGrupo(): void {
    this.loading.set(true);
    this.error.set('');

    this.grupoService.getGrupo(this.grupoId).subscribe({
      next: (data) => {
        this.grupo.set(data);
        this.formulario.patchValue({
          correl_grupo: data.correl_grupo,
          nivel_id: data.nivel_id,
          capacidad_atencion: data.capacidad_atencion,
          capacidad_fisica: data.capacidad_fisica
        });
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar el grupo');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.notificationService.warning('Formulario inválido', 'Por favor completa todos los campos obligatorios');
      return;
    }

    this.saving.set(true);
    const formValue = this.formulario.value;
    const grupo = this.grupo();

    if (!grupo) {
      this.notificationService.error('Error', 'No se pudo cargar la información del grupo');
      this.saving.set(false);
      return;
    }

    const data = {
      correl_grupo: Number(formValue.correl_grupo),
      nivel_id: Number(formValue.nivel_id),
      establecimiento_codigo: grupo.establecimiento_codigo,
      capacidad_atencion: Number(formValue.capacidad_atencion),
      capacidad_fisica: Number(formValue.capacidad_fisica)
    };

    this.grupoService.actualizarGrupo(this.grupoId, data).subscribe({
      next: () => {
        this.notificationService.success('Grupo actualizado', 'El grupo ha sido actualizado exitosamente');
        this.volver();
      },
      error: (err) => {
        // El interceptor ya muestra el error del backend
        this.saving.set(false);
      }
    });
  }

  volver(): void {
    this.location.back();
  }

  hasError(field: string): boolean {
    const control = this.formulario.get(field);
    return !!(control && control.invalid && control.touched);
  }

  getErrorMessage(field: string): string {
    const control = this.formulario.get(field);
    if (!control || !control.errors) return '';

    if (control.errors['required']) return 'Este campo es obligatorio';
    if (control.errors['min']) {
      const min = control.errors['min'].min;
      return `El valor mínimo es ${min}`;
    }

    return 'Campo inválido';
  }
}
