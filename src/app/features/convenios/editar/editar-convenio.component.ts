import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConvenioService } from '../../../core/services/convenio.service';
import { EntidadService } from '../../../core/services/entidad.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Entidad } from '../../../core/models/entidad.model';
import { Convenio, TipoConvenio, EstadoConvenio } from '../../../core/models/convenio.model';

@Component({
  selector: 'app-editar-convenio',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './editar-convenio.component.html',
  styleUrl: './editar-convenio.component.css'
})
export class EditarConvenioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly convenioService = inject(ConvenioService);
  private readonly entidadService = inject(EntidadService);

  formulario!: FormGroup;
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  entidades = signal<Entidad[]>([]);
  id = 0;

  tiposConvenio: TipoConvenio[] = ['Marco', 'Específico', 'Complementario'];
  estadosConvenio: EstadoConvenio[] = ['Vigente', 'Vencido', 'Suspendido', 'Terminado'];

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id') || '0');
    this.inicializarFormulario();
    this.cargarDatos();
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
      estado: ['', [Validators.required]],
      descripcion: [''],
      resolucion: ['', [Validators.maxLength(100)]]
    });
  }

  private cargarDatos(): void {
    // Cargar entidades
    this.entidadService.getEntidades().subscribe({
      next: (data) => this.entidades.set(data.filter(e => e.activa)),
      error: (err) => console.error('Error al cargar entidades:', err)
    });

    // Cargar convenio
    this.convenioService.getConvenio(this.id).subscribe({
      next: (convenio) => {
        this.cargarFormulario(convenio);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar el convenio');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  private cargarFormulario(convenio: Convenio): void {
    // Extraer solo la fecha (YYYY-MM-DD)
    const fechaInicio = convenio.fecha_inicio.split(' ')[0];
    const fechaTermino = convenio.fecha_termino.split(' ')[0];

    this.formulario.patchValue({
      numero: convenio.numero,
      nombre: convenio.nombre,
      entidad_id: convenio.entidad_id,
      tipo: convenio.tipo,
      fecha_inicio: fechaInicio,
      fecha_termino: fechaTermino,
      monto: convenio.monto,
      estado: convenio.estado,
      descripcion: convenio.descripcion || '',
      resolucion: convenio.resolucion || ''
    });
  }

  onSubmit(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.error.set('Por favor, completa todos los campos requeridos correctamente');
      return;
    }

    this.saving.set(true);
    this.error.set('');

    const formValue = this.formulario.value;

    const data = {
      numero: formValue.numero,
      nombre: formValue.nombre,
      entidad_id: Number(formValue.entidad_id),
      tipo: formValue.tipo,
      fecha_inicio: formValue.fecha_inicio,
      fecha_termino: formValue.fecha_termino,
      monto: Number(formValue.monto),
      estado: formValue.estado,
      descripcion: formValue.descripcion || undefined,
      resolucion: formValue.resolucion || undefined
    };

    this.convenioService.actualizarConvenio(this.id, data).subscribe({
      next: () => {
        this.router.navigate(['/convenios']);
      },
      error: (err) => {
        this.error.set('Error al actualizar el convenio. Por favor, intenta nuevamente.');
        this.saving.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/convenios']);
  }
}
