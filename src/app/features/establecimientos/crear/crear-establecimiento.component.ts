import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { ComunaService } from '../../../core/services/comuna.service';
import { ModalidadService } from '../../../core/services/modalidad.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Comuna } from '../../../core/models/comuna.model';
import { Modalidad } from '../../../core/models/modalidad.model';

@Component({
  selector: 'app-crear-establecimiento',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './crear-establecimiento.component.html',
  styleUrl: './crear-establecimiento.component.css'
})
export class CrearEstablecimientoComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly establecimientoService = inject(EstablecimientoService);
  private readonly comunaService = inject(ComunaService);
  private readonly modalidadService = inject(ModalidadService);

  formulario!: FormGroup;
  loading = signal(false);
  error = signal('');
  comunas = signal<Comuna[]>([]);
  modalidades = signal<Modalidad[]>([]);

  ngOnInit(): void {
    this.inicializarFormulario();
    this.cargarDatos();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      codigo: ['', [Validators.required, Validators.maxLength(20)]],
      rbd: ['', [Validators.required, Validators.maxLength(20)]],
      nombre: ['', [Validators.required, Validators.maxLength(200)]],
      direccion: ['', [Validators.required, Validators.maxLength(200)]],
      direccion_numero: ['', [Validators.required, Validators.min(0)]],
      latitud: [''],
      longitud: [''],
      ruralidad: ['', [Validators.required]],
      zona_extrema: [false, [Validators.required]],
      estado: ['Activo', [Validators.required]],
      fecha_creacion: ['', [Validators.required]],
      fecha_apertura: ['', [Validators.required]],
      telefono: [''],
      email: ['', [Validators.email]],
      comuna: ['', [Validators.required]],
      modalidad: ['', [Validators.required]],
      dependencia: ['', [Validators.required]],
      jornada: ['', [Validators.required]],
      administracion: ['', [Validators.required]],
      financiamiento: ['', [Validators.required]]
    });
  }

  private cargarDatos(): void {
    // Cargar comunas
    this.comunaService.getComunas().subscribe({
      next: (data) => this.comunas.set(data),
      error: (err) => console.error('Error al cargar comunas:', err)
    });

    // Cargar modalidades
    this.modalidadService.getModalidades().subscribe({
      next: (data) => this.modalidades.set(data),
      error: (err) => console.error('Error al cargar modalidades:', err)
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

    // Convertir fecha a formato "YYYY-MM-DD HH:MM:SS"
    const formatearFecha = (fecha: string) => {
      return fecha ? `${fecha} 00:00:00` : '';
    };

    const data = {
      ...formValue,
      fecha_creacion: formatearFecha(formValue.fecha_creacion),
      fecha_apertura: formatearFecha(formValue.fecha_apertura),
      direccion_numero: Number(formValue.direccion_numero),
      comuna: Number(formValue.comuna),
      modalidad: Number(formValue.modalidad),
      latitud: formValue.latitud ? Number(formValue.latitud) : undefined,
      longitud: formValue.longitud ? Number(formValue.longitud) : undefined
    };

    this.establecimientoService.crearEstablecimiento(data).subscribe({
      next: () => {
        this.router.navigate(['/establecimientos']);
      },
      error: (err) => {
        this.error.set('Error al crear el establecimiento. Por favor, intenta nuevamente.');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/establecimientos']);
  }
}
