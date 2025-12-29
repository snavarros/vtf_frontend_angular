import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormacionInicialService } from '../../../core/services/formacion-inicial.service';
import { FuncionarioService } from '../../../core/services/funcionario.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Funcionario } from '../../../core/models/funcionario.model';

@Component({
  selector: 'app-crear-formacion-inicial',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './crear-formacion-inicial.component.html',
  styleUrl: './crear-formacion-inicial.component.css'
})
export class CrearFormacionInicialComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly formacionService = inject(FormacionInicialService);
  private readonly funcionarioService = inject(FuncionarioService);

  formulario!: FormGroup;
  loading = signal(false);
  error = signal('');

  // Funcionarios disponibles
  funcionarios = signal<Funcionario[]>([]);
  loadingFuncionarios = signal(false);

  // Funcionario preseleccionado (si viene de params)
  funcionarioIdPreseleccionado = signal<string | null>(null);

  ngOnInit(): void {
    this.inicializarFormulario();
    this.cargarFuncionarios();

    // Verificar si hay un funcionario preseleccionado
    this.route.paramMap.subscribe(params => {
      const funcId = params.get('funcionario_id');
      if (funcId) {
        this.funcionarioIdPreseleccionado.set(funcId);
        this.formulario.patchValue({ funcionario_id: funcId });
      }
    });
  }

  private inicializarFormulario(): void {
    const currentYear = new Date().getFullYear();

    this.formulario = this.fb.group({
      funcionario_id: ['', [Validators.required]],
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

  private cargarFuncionarios(): void {
    this.loadingFuncionarios.set(true);

    this.funcionarioService.getFuncionarios().subscribe({
      next: (data) => {
        this.funcionarios.set(data);
        this.loadingFuncionarios.set(false);
      },
      error: (err) => {
        console.error('Error al cargar funcionarios:', err);
        this.loadingFuncionarios.set(false);
      }
    });
  }

  getNombreCompleto(funcionario: Funcionario): string {
    return `${funcionario.nombre} ${funcionario.primer_apellido} ${funcionario.segundo_apellido || ''}`.trim();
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
      funcionario_id: formValue.funcionario_id,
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

    this.formacionService.crearFormacionInicial(data).subscribe({
      next: () => {
        if (this.funcionarioIdPreseleccionado()) {
          this.router.navigate(['/funcionarios/detalle', this.funcionarioIdPreseleccionado()]);
        } else {
          this.router.navigate(['/formacion-inicial']);
        }
      },
      error: (err) => {
        this.error.set('Error al crear la formación inicial. Por favor, intenta nuevamente.');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    if (this.funcionarioIdPreseleccionado()) {
      this.router.navigate(['/funcionarios/detalle', this.funcionarioIdPreseleccionado()]);
    } else {
      this.router.navigate(['/formacion-inicial']);
    }
  }
}
