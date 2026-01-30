import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { EntidadService } from '../../../core/services/entidad.service';
import { RegionService } from '../../../core/services/region.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Entidad, EntidadRegional } from '../../../core/models/entidad.model';
import { Region } from '../../../core/models/region.model';

@Component({
  selector: 'app-editar-entidad-regional',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './editar-entidad-regional.component.html'
})
export class EditarEntidadRegionalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly entidadService = inject(EntidadService);
  private readonly regionService = inject(RegionService);

  formulario!: FormGroup;
  loading = signal(false);
  loadingData = signal(true);
  error = signal('');

  entidades = signal<Entidad[]>([]);
  regiones = signal<Region[]>([]);
  entidadRegionalId!: string;

  ngOnInit(): void {
    this.entidadRegionalId = this.route.snapshot.paramMap.get('id')!;
    this.inicializarFormulario();
    this.cargarDatos();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      entidad_id: ['', [Validators.required]],
      region_codigo: ['', [Validators.required]],
      fecha_inicio: ['', [Validators.required]],
      fecha_termino: [''],
      activa: [true, [Validators.required]]
    });
  }

  private cargarDatos(): void {
    // Cargar entidades
    this.entidadService.getEntidades({ limit: 1000 }).subscribe({
      next: (response) => this.entidades.set(response.data),
      error: (err) => console.error('Error al cargar entidades:', err)
    });

    // Cargar regiones
    this.regionService.getRegiones().subscribe({
      next: (data) => this.regiones.set(data),
      error: (err) => console.error('Error al cargar regiones:', err)
    });

    // Cargar entidad regional actual
    this.entidadService.getEntidadRegional(this.entidadRegionalId).subscribe({
      next: (data) => {
        this.cargarFormulario(data);
        this.loadingData.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar la entidad regional');
        this.loadingData.set(false);
        console.error('Error:', err);
      }
    });
  }

  private cargarFormulario(data: EntidadRegional): void {
    this.formulario.patchValue({
      entidad_id: data.entidad.id,
      region_codigo: data.region.codigo,
      fecha_inicio: data.fecha_inicio,
      fecha_termino: data.fecha_termino || '',
      activa: data.activa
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
      entidad_id: formValue.entidad_id,
      region_codigo: Number(formValue.region_codigo),
      fecha_inicio: formValue.fecha_inicio,
      fecha_termino: formValue.fecha_termino || null,
      activa: formValue.activa
    };

    this.entidadService.actualizarEntidadRegional(this.entidadRegionalId, data).subscribe({
      next: () => {
        this.router.navigate(['/entidades-regionales']);
      },
      error: (err) => {
        this.error.set('Error al actualizar la entidad regional. Por favor, intenta nuevamente.');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/entidades-regionales']);
  }
}
