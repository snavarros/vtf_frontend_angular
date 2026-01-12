import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConvenioService } from '../../../core/services/convenio.service';
import { EntidadService } from '../../../core/services/entidad.service';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { EntidadRegional } from '../../../core/models/entidad.model';
import { Establecimiento } from '../../../core/models/establecimiento.model';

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
  private readonly establecimientoService = inject(EstablecimientoService);

  formulario!: FormGroup;
  loading = signal(false);
  error = signal('');
  entidadesRegionales = signal<EntidadRegional[]>([]);
  establecimientos = signal<Establecimiento[]>([]);

  ngOnInit(): void {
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
    this.entidadService.getEntidadesRegionales().subscribe({
      next: (data) => this.entidadesRegionales.set(data.filter(er => er.activa)),
      error: (err) => console.error('Error al cargar entidades regionales:', err)
    });

    this.establecimientoService.getEstablecimientos().subscribe({
      next: (response) => this.establecimientos.set(response.data),
      error: (err) => console.error('Error al cargar establecimientos:', err)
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
      entidad_regional_id: formValue.entidad_regional_id,
      establecimiento_codigo: formValue.establecimiento_codigo,
      fecha_inicio: formValue.fecha_inicio,
      fecha_termino: formValue.fecha_termino || null,
      activo: formValue.activo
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
