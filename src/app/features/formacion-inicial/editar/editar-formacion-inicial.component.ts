import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormacionInicialService } from '../../../core/services/formacion-inicial.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { FormacionInicial } from '../../../core/models/formacion-inicial.model';

@Component({
  selector: 'app-editar-formacion-inicial',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './editar-formacion-inicial.component.html',
  styleUrl: './editar-formacion-inicial.component.css'
})
export class EditarFormacionInicialComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly formacionService = inject(FormacionInicialService);

  formulario!: FormGroup;
  loading = signal(false);
  loadingData = signal(true);
  error = signal('');
  formacionId = signal<string>('');
  formacion = signal<FormacionInicial | null>(null);

  ngOnInit(): void {
    this.inicializarFormulario();

    // Obtener ID de la formación desde la ruta
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.formacionId.set(id);
        this.cargarFormacion(id);
      }
    });
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      anio_titulacion: ['', [Validators.required, Validators.min(1900), Validators.max(2100)]],
      titulo: ['', [Validators.required, Validators.maxLength(200)]],
      tipo_titulo: ['', [Validators.required]],
      especialidad: [''],
      institucion: ['', [Validators.required, Validators.maxLength(200)]],
      tipo_institucion: ['', [Validators.required]],
      duracion_carrera_semestral: ['', [Validators.required, Validators.min(1)]],
      modalidad_estudios: ['', [Validators.required]],
      mencion: [''],
      fecha_titulacion: [''],
      validado: [false],
      pais_titulacion: ['Chile', [Validators.required]],
      es_predeterminado: [false]
    });
  }

  private cargarFormacion(id: string): void {
    this.loadingData.set(true);
    this.error.set('');

    this.formacionService.getFormacionInicialPorId(id).subscribe({
      next: (data) => {
        this.formacion.set(data);
        this.formulario.patchValue({
          anio_titulacion: data.anio_titulacion,
          titulo: data.titulo,
          tipo_titulo: data.tipo_titulo,
          especialidad: data.especialidad || '',
          institucion: data.institucion,
          tipo_institucion: data.tipo_institucion,
          duracion_carrera_semestral: data.duracion_carrera_semestral,
          modalidad_estudios: data.modalidad_estudios,
          mencion: data.mencion || '',
          fecha_titulacion: data.fecha_titulacion || '',
          validado: data.validado,
          pais_titulacion: data.pais_titulacion,
          es_predeterminado: data.es_predeterminado
        });
        this.loadingData.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar la formación inicial');
        this.loadingData.set(false);
        console.error('Error:', err);
      }
    });
  }

  getNombreCompletoFuncionario(): string {
    const f = this.formacion()?.funcionario;
    if (!f) return '';
    return `${f.nombre} ${f.primer_apellido} ${f.segundo_apellido || ''}`.trim();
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
      anio_titulacion: Number(formValue.anio_titulacion),
      titulo: formValue.titulo,
      tipo_titulo: formValue.tipo_titulo,
      especialidad: formValue.especialidad || undefined,
      institucion: formValue.institucion,
      tipo_institucion: formValue.tipo_institucion,
      duracion_carrera_semestral: Number(formValue.duracion_carrera_semestral),
      modalidad_estudios: formValue.modalidad_estudios,
      mencion: formValue.mencion || undefined,
      fecha_titulacion: formValue.fecha_titulacion || undefined,
      validado: formValue.validado === true,
      pais_titulacion: formValue.pais_titulacion,
      es_predeterminado: formValue.es_predeterminado === true
    };

    this.formacionService.actualizarFormacionInicial(this.formacionId(), data).subscribe({
      next: () => {
        this.router.navigate(['/formacion-inicial/detalle', this.formacionId()]);
      },
      error: (err) => {
        this.error.set('Error al actualizar la formación inicial. Por favor, intenta nuevamente.');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/formacion-inicial/detalle', this.formacionId()]);
  }
}
