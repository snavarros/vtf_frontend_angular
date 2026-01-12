import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConvenioService } from '../../../core/services/convenio.service';
import { EntidadService } from '../../../core/services/entidad.service';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { EntidadRegional } from '../../../core/models/entidad.model';
import { Establecimiento } from '../../../core/models/establecimiento.model';
import { Convenio } from '../../../core/models/convenio.model';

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
  private readonly establecimientoService = inject(EstablecimientoService);

  formulario!: FormGroup;
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  entidadesRegionales = signal<EntidadRegional[]>([]);
  establecimientos = signal<Establecimiento[]>([]);
  id = '';

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    this.inicializarFormulario();
    this.cargarDatos();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      entidad_regional_id: ['', [Validators.required]],
      establecimiento_codigo: ['', [Validators.required]],
      fecha_inicio: ['', [Validators.required]],
      fecha_termino: [''],
      activo: [true, [Validators.required]]
    });
  }

  private cargarDatos(): void {
    // Cargar entidades regionales
    this.entidadService.getEntidadesRegionales().subscribe({
      next: (data) => this.entidadesRegionales.set(data.filter(er => er.activa)),
      error: (err) => console.error('Error al cargar entidades regionales:', err)
    });

    // Cargar establecimientos
    this.establecimientoService.getEstablecimientos().subscribe({
      next: (response) => this.establecimientos.set(response.data),
      error: (err) => console.error('Error al cargar establecimientos:', err)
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
    const fechaInicio = convenio.fecha_inicio.split('T')[0];
    const fechaTermino = convenio.fecha_termino ? convenio.fecha_termino.split('T')[0] : '';

    this.formulario.patchValue({
      entidad_regional_id: convenio.entidad_regional.id,
      establecimiento_codigo: convenio.establecimiento.codigo,
      fecha_inicio: fechaInicio,
      fecha_termino: fechaTermino,
      activo: convenio.activo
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
      entidad_regional_id: formValue.entidad_regional_id,
      establecimiento_codigo: formValue.establecimiento_codigo,
      fecha_inicio: formValue.fecha_inicio,
      fecha_termino: formValue.fecha_termino || null,
      activo: formValue.activo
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
