import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { EntidadService } from '../../../core/services/entidad.service';
import { ComunaService } from '../../../core/services/comuna.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Comuna } from '../../../core/models/comuna.model';
import { TipoEntidad } from '../../../core/models/entidad.model';

@Component({
  selector: 'app-crear-entidad',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './crear-entidad.component.html'
})
export class CrearEntidadComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly entidadService = inject(EntidadService);
  private readonly comunaService = inject(ComunaService);

  formulario!: FormGroup;
  loading = signal(false);
  error = signal('');
  comunas = signal<Comuna[]>([]);

  tiposEntidad: { value: TipoEntidad; label: string }[] = [
    { value: 'ONG', label: 'ONG' },
    { value: 'Municipalidad', label: 'Municipalidad' },
    { value: 'CorporacionMunicipal', label: 'Corporación Municipal' },
    { value: 'UniversidadPrivada', label: 'Universidad Privada' },
    { value: 'SLEP', label: 'SLEP' },
    { value: 'UniversidadEstatal', label: 'Universidad Estatal' }
  ];

  ngOnInit(): void {
    this.inicializarFormulario();
    this.cargarComunas();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      id: ['', [Validators.required, Validators.min(1)]],
      rut: ['', [Validators.required, Validators.maxLength(12)]],
      nombre: ['', [Validators.required, Validators.maxLength(255)]],
      subtitulo: ['', [Validators.required]],
      tipo: ['', [Validators.required]],
      comuna_id: ['', [Validators.required]],
      rut_representante: ['', [Validators.required, Validators.maxLength(12)]],
      nombre_representante: ['', [Validators.required, Validators.maxLength(255)]],
      email_representante: this.fb.array([this.fb.control('', [Validators.required, Validators.email])]),
      telefono_representante: this.fb.array([this.fb.control('', [Validators.required])]),
      activa: [true, [Validators.required]]
    });
  }

  private cargarComunas(): void {
    this.comunaService.getComunas().subscribe({
      next: (data) => this.comunas.set(data),
      error: (err) => console.error('Error al cargar comunas:', err)
    });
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
      this.error.set('Por favor, completa todos los campos requeridos correctamente');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    const formValue = this.formulario.value;

    const data = {
      id: Number(formValue.id),
      rut: formValue.rut,
      nombre: formValue.nombre,
      subtitulo: Number(formValue.subtitulo),
      tipo: formValue.tipo,
      comuna_id: Number(formValue.comuna_id),
      rut_representante: formValue.rut_representante,
      nombre_representante: formValue.nombre_representante,
      email_representante: formValue.email_representante,
      telefono_representante: formValue.telefono_representante,
      activa: formValue.activa
    };

    this.entidadService.crearEntidad(data).subscribe({
      next: () => {
        this.router.navigate(['/entidades']);
      },
      error: (err) => {
        this.error.set('Error al crear la entidad. Por favor, intenta nuevamente.');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/entidades']);
  }
}
