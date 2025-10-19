import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { EntidadService } from '../../../core/services/entidad.service';
import { ComunaService } from '../../../core/services/comuna.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Comuna } from '../../../core/models/comuna.model';
import { Entidad, TipoEntidad } from '../../../core/models/entidad.model';

@Component({
  selector: 'app-editar-entidad',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './editar-entidad.component.html'
})
export class EditarEntidadComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly entidadService = inject(EntidadService);
  private readonly comunaService = inject(ComunaService);

  formulario!: FormGroup;
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  comunas = signal<Comuna[]>([]);
  id = 0;

  tiposEntidad: { value: TipoEntidad; label: string }[] = [
    { value: 'ONG', label: 'ONG' },
    { value: 'Municipalidad', label: 'Municipalidad' },
    { value: 'CorporacionMunicipal', label: 'Corporación Municipal' },
    { value: 'UniversidadPrivada', label: 'Universidad Privada' },
    { value: 'SLEP', label: 'SLEP' },
    { value: 'UniversidadEstatal', label: 'Universidad Estatal' }
  ];

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id') || '0');
    this.inicializarFormulario();
    this.cargarDatos();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      rut: ['', [Validators.required, Validators.maxLength(12)]],
      nombre: ['', [Validators.required, Validators.maxLength(255)]],
      tipo: ['', [Validators.required]],
      subtitulo: ['', [Validators.required]],
      comuna_id: ['', [Validators.required]],
      rut_representante: ['', [Validators.required, Validators.maxLength(12)]],
      nombre_representante: ['', [Validators.required, Validators.maxLength(255)]],
      email_representante: this.fb.array([]),
      telefono_representante: this.fb.array([]),
      activa: [true, [Validators.required]]
    });
  }

  private cargarDatos(): void {
    // Cargar comunas
    this.comunaService.getComunas().subscribe({
      next: (data) => this.comunas.set(data),
      error: (err) => console.error('Error al cargar comunas:', err)
    });

    // Cargar entidad
    this.entidadService.getEntidad(this.id).subscribe({
      next: (entidad) => {
        this.cargarFormulario(entidad);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar la entidad');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  private cargarFormulario(entidad: Entidad): void {
    this.formulario.patchValue({
      rut: entidad.rut,
      nombre: entidad.nombre,
      tipo: entidad.tipo,
      subtitulo: entidad.subtitulo,
      comuna_id: entidad.comuna.id,
      rut_representante: entidad.rut_representante,
      nombre_representante: entidad.nombre_representante,
      activa: entidad.activa
    });

    // Cargar emails
    const emailArray = this.emailsRepresentante;
    emailArray.clear();
    if (entidad.email_representante && entidad.email_representante.length > 0) {
      entidad.email_representante.forEach(email => {
        emailArray.push(this.fb.control(email, [Validators.required, Validators.email]));
      });
    } else {
      // Si no hay emails, agregar uno vacío
      emailArray.push(this.fb.control('', [Validators.required, Validators.email]));
    }

    // Cargar teléfonos
    const telefonoArray = this.telefonosRepresentante;
    telefonoArray.clear();
    if (entidad.telefono_representante && entidad.telefono_representante.length > 0) {
      entidad.telefono_representante.forEach(telefono => {
        telefonoArray.push(this.fb.control(telefono, [Validators.required]));
      });
    } else {
      // Si no hay teléfonos, agregar uno vacío
      telefonoArray.push(this.fb.control('', [Validators.required]));
    }
  }

  get emailsRepresentante(): FormArray {
    return this.formulario.get('email_representante') as FormArray;
  }

  get telefonosRepresentante(): FormArray {
    return this.formulario.get('telefono_representante') as FormArray;
  }

  agregarEmail(): void {
    this.emailsRepresentante.push(this.fb.control('', [Validators.required, Validators.email]));
  }

  eliminarEmail(index: number): void {
    if (this.emailsRepresentante.length > 1) {
      this.emailsRepresentante.removeAt(index);
    }
  }

  agregarTelefono(): void {
    this.telefonosRepresentante.push(this.fb.control('', [Validators.required]));
  }

  eliminarTelefono(index: number): void {
    if (this.telefonosRepresentante.length > 1) {
      this.telefonosRepresentante.removeAt(index);
    }
  }

  onSubmit(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      console.log('Formulario inválido:', this.formulario.errors);
      console.log('Controles con errores:');
      Object.keys(this.formulario.controls).forEach(key => {
        const control = this.formulario.get(key);
        if (control?.invalid) {
          console.log(`- ${key}:`, control.errors);
        }
      });
      this.error.set('Por favor, completa todos los campos requeridos correctamente');
      return;
    }

    this.saving.set(true);
    this.error.set('');

    const formValue = this.formulario.value;

    const data = {
      rut: formValue.rut,
      nombre: formValue.nombre,
      tipo: formValue.tipo,
      subtitulo: Number(formValue.subtitulo),
      comuna_id: Number(formValue.comuna_id),
      rut_representante: formValue.rut_representante,
      nombre_representante: formValue.nombre_representante,
      email_representante: formValue.email_representante.filter((e: string) => e.trim() !== ''),
      telefono_representante: formValue.telefono_representante.filter((t: string) => t.trim() !== ''),
      activa: formValue.activa
    };

    this.entidadService.actualizarEntidad(this.id, data).subscribe({
      next: () => {
        this.router.navigate(['/entidades']);
      },
      error: (err) => {
        this.error.set('Error al actualizar la entidad. Por favor, intenta nuevamente.');
        this.saving.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/entidades']);
  }
}
