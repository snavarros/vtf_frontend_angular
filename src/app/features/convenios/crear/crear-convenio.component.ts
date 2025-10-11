import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConvenioService } from '../../../core/services/convenio.service';
import { EntidadService } from '../../../core/services/entidad.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Entidad } from '../../../core/models/entidad.model';
import { TipoConvenio, EstadoConvenio } from '../../../core/models/convenio.model';

@Component({
  selector: 'app-crear-convenio',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './crear-convenio.component.html',
  styleUrl: './crear-convenio.component.css'
})
export class CrearConvenioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly convenioService = inject(ConvenioService);
  private readonly entidadService = inject(EntidadService);

  formulario!: FormGroup;
  loading = signal(false);
  error = signal('');
  entidades = signal<Entidad[]>([]);

  tiposConvenio: TipoConvenio[] = ['Marco', 'Específico', 'Complementario'];
  estadosConvenio: EstadoConvenio[] = ['Vigente', 'Vencido', 'Suspendido', 'Terminado'];

  ngOnInit(): void {
    this.inicializarFormulario();
    this.cargarEntidades();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      numero: ['', [Validators.required, Validators.maxLength(50)]],
      nombre: ['', [Validators.required, Validators.maxLength(200)]],
      entidad_id: ['', [Validators.required]],
      tipo: ['', [Validators.required]],
      fecha_inicio: ['', [Validators.required]],
      fecha_termino: ['', [Validators.required]],
      monto: ['', [Validators.required, Validators.min(0)]],
      estado: ['Vigente', [Validators.required]],
      descripcion: [''],
      resolucion: ['', [Validators.maxLength(100)]]
    });
  }

  private cargarEntidades(): void {
    this.entidadService.getEntidades().subscribe({
      next: (data) => this.entidades.set(data.filter(e => e.activa)),
      error: (err) => console.error('Error al cargar entidades:', err)
    });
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
      ...formValue,
      entidad_id: Number(formValue.entidad_id),
      monto: Number(formValue.monto),
      fecha_inicio: formValue.fecha_inicio,
      fecha_termino: formValue.fecha_termino
    };

    this.convenioService.crearConvenio(data).subscribe({
      next: () => {
        this.router.navigate(['/convenios']);
      },
      error: (err) => {
        this.error.set('Error al crear el convenio. Por favor, intenta nuevamente.');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/convenios']);
  }
}
