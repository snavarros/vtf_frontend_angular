import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { ComunaService } from '../../../core/services/comuna.service';
import { ModalidadService } from '../../../core/services/modalidad.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Comuna } from '../../../core/models/comuna.model';
import { Modalidad } from '../../../core/models/modalidad.model';
import { Establecimiento, ActualizarEstablecimientoRequest } from '../../../core/models/establecimiento.model';

@Component({
  selector: 'app-editar-establecimiento',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './editar-establecimiento.component.html'
})
export class EditarEstablecimientoComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly establecimientoService = inject(EstablecimientoService);
  private readonly comunaService = inject(ComunaService);
  private readonly modalidadService = inject(ModalidadService);

  formulario!: FormGroup;
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  comunas = signal<Comuna[]>([]);
  modalidades = signal<Modalidad[]>([]);
  codigo = '';

  ngOnInit(): void {
    this.codigo = this.route.snapshot.paramMap.get('codigo') || '';
    this.inicializarFormulario();
    this.cargarDatos();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      rbd: ['', [Validators.required, Validators.maxLength(20)]],
      nombre: ['', [Validators.required, Validators.maxLength(200)]],
      direccion: ['', [Validators.required, Validators.maxLength(200)]],
      direccion_numero: ['', [Validators.required, Validators.min(0)]],
      latitud: [''],
      longitud: [''],
      ruralidad: ['', [Validators.required]],
      zona_extrema: [false, [Validators.required]],
      estado: ['', [Validators.required]],
      fecha_apertura: ['', [Validators.required]],
      fecha_creacion: ['', [Validators.required]],
      telefono: [''],
      email: ['', [Validators.email]],
      comuna: ['', [Validators.required]],
      modalidad: ['', [Validators.required]],
      dependencia: ['', [Validators.required]],
      jornada: ['', [Validators.required]],
      administracion: ['', [Validators.required]],
      financiamiento: ['', [Validators.required]],
      capacidad_atencion: ['', [Validators.required, Validators.min(0)]],
      capacidad_fisica: ['', [Validators.required, Validators.min(0)]]
    });

    // Escuchar cambios en Ruralidad para controlar zona_extrema
    this.formulario.get('ruralidad')?.valueChanges.subscribe(ruralidad => {
      this.onRuralidadChange(ruralidad);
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

    // Cargar establecimiento
    this.establecimientoService.getEstablecimiento(this.codigo).subscribe({
      next: (establecimiento) => {
        this.cargarFormulario(establecimiento);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar el establecimiento');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  /**
   * Maneja el cambio de ruralidad y controla el campo zona_extrema
   */
  onRuralidadChange(ruralidad: string): void {
    const zonaExtremaControl = this.formulario.get('zona_extrema');

    if (ruralidad === 'Urbano') {
      // Si es urbano, establecer zona_extrema en false y deshabilitar el campo
      zonaExtremaControl?.setValue(false);
      zonaExtremaControl?.disable();
    } else if (ruralidad === 'Rural') {
      // Si es rural, habilitar el campo para que el usuario pueda cambiarlo
      zonaExtremaControl?.enable();
    }
  }

  private cargarFormulario(establecimiento: Establecimiento): void {
    // Extraer solo la fecha (YYYY-MM-DD) de las fechas
    const extraerFecha = (fecha: string) => {
      if (!fecha) return '';
      // Puede venir como "YYYY-MM-DD" o "YYYY-MM-DD HH:MM:SS" o "YYYY-MM-DDTHH:MM:SS"
      return fecha.split('T')[0].split(' ')[0];
    };

    const fechaApertura = extraerFecha(establecimiento.fecha_apertura);
    const fechaCreacion = extraerFecha(establecimiento.fecha_creacion);

    this.formulario.patchValue({
      rbd: establecimiento.rbd,
      nombre: establecimiento.nombre,
      direccion: establecimiento.direccion,
      direccion_numero: establecimiento.direccion_numero ?? '',
      latitud: establecimiento.latitud || '',
      longitud: establecimiento.longitud || '',
      ruralidad: establecimiento.ruralidad,
      zona_extrema: establecimiento.zona_extrema,
      estado: establecimiento.estado,
      fecha_apertura: fechaApertura,
      fecha_creacion: fechaCreacion,
      telefono: establecimiento.telefono || '',
      email: establecimiento.email || '',
      comuna: establecimiento.comuna.id,
      modalidad: establecimiento.modalidad.id,
      dependencia: establecimiento.dependencia,
      jornada: establecimiento.jornada,
      administracion: establecimiento.administracion,
      financiamiento: establecimiento.financiamiento,
      capacidad_atencion: establecimiento.capacidad_atencion,
      capacidad_fisica: establecimiento.capacidad_fisica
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

    const formValue = this.formulario.getRawValue(); // getRawValue() incluye campos deshabilitados

    // Convertir fecha a formato ISO 8601 (YYYY-MM-DDTHH:MM:SS)
    const formatearFecha = (fecha: string) => {
      return fecha ? `${fecha} 00:00:00` : '';
    };

    const data: ActualizarEstablecimientoRequest = {
      codigo: this.codigo,
      rbd: formValue.rbd || null,
      nombre: formValue.nombre,
      direccion: formValue.direccion || null,
      direccion_numero: formValue.direccion_numero ? Number(formValue.direccion_numero) : null,
      latitud: formValue.latitud ? Number(formValue.latitud) : null,
      longitud: formValue.longitud ? Number(formValue.longitud) : null,
      ruralidad: formValue.ruralidad,
      zona_extrema: formValue.zona_extrema === true || formValue.zona_extrema === 'true',
      estado: formValue.estado,
      fecha_creacion: formatearFecha(formValue.fecha_creacion),
      fecha_apertura: formatearFecha(formValue.fecha_apertura),
      telefono: formValue.telefono || null,
      email: formValue.email || null,
      comuna: Number(formValue.comuna),
      modalidad: Number(formValue.modalidad),
      dependencia: formValue.dependencia,
      jornada: formValue.jornada,
      administracion: formValue.administracion,
      financiamiento: formValue.financiamiento,
      capacidad_atencion: Number(formValue.capacidad_atencion),
      capacidad_fisica: Number(formValue.capacidad_fisica)
    };

    this.establecimientoService.actualizarEstablecimiento(this.codigo, data).subscribe({
      next: () => {
        this.router.navigate(['/establecimientos']);
      },
      error: (err) => {
        this.error.set('Error al actualizar el establecimiento. Por favor, intenta nuevamente.');
        this.saving.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/establecimientos']);
  }
}
