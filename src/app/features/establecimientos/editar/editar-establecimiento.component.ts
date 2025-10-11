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
import { Establecimiento } from '../../../core/models/establecimiento.model';

@Component({
  selector: 'app-editar-establecimiento',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './editar-establecimiento.component.html',
  styleUrl: './editar-establecimiento.component.css'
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
      telefono: [''],
      email: ['', [Validators.email]],
      comuna: ['', [Validators.required]],
      modalidad: ['', [Validators.required]],
      dependencia: ['', [Validators.required]],
      jornada: ['', [Validators.required]],
      administracion: ['', [Validators.required]],
      financiamiento: ['', [Validators.required]],
      capacidad_sala_cuna: ['', [Validators.min(0)]],
      capacidad_medio_menor: ['', [Validators.min(0)]],
      capacidad_medio_mayor: ['', [Validators.min(0)]],
      capacidad_transicion_menor: ['', [Validators.min(0)]],
      capacidad_transicion_mayor: ['', [Validators.min(0)]]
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

  private cargarFormulario(establecimiento: Establecimiento): void {
    // Extraer solo la fecha (YYYY-MM-DD) de fecha_apertura
    const fechaApertura = establecimiento.fecha_apertura.split(' ')[0];

    this.formulario.patchValue({
      rbd: establecimiento.rbd,
      nombre: establecimiento.nombre,
      direccion: establecimiento.direccion,
      direccion_numero: establecimiento.direccion_numero,
      latitud: establecimiento.latitud || '',
      longitud: establecimiento.longitud || '',
      ruralidad: establecimiento.ruralidad,
      zona_extrema: establecimiento.zona_extrema,
      estado: establecimiento.estado,
      fecha_apertura: fechaApertura,
      telefono: establecimiento.telefono || '',
      email: establecimiento.email || '',
      comuna: establecimiento.comuna,
      modalidad: establecimiento.modalidad,
      dependencia: establecimiento.dependencia,
      jornada: establecimiento.jornada,
      administracion: establecimiento.administracion,
      financiamiento: establecimiento.financiamiento,
      capacidad_sala_cuna: establecimiento.capacidad_sala_cuna || '',
      capacidad_medio_menor: establecimiento.capacidad_medio_menor || '',
      capacidad_medio_mayor: establecimiento.capacidad_medio_mayor || '',
      capacidad_transicion_menor: establecimiento.capacidad_transicion_menor || '',
      capacidad_transicion_mayor: establecimiento.capacidad_transicion_mayor || ''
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

    // Convertir fecha a formato "YYYY-MM-DD HH:MM:SS"
    const formatearFecha = (fecha: string) => {
      return fecha ? `${fecha} 00:00:00` : '';
    };

    const data = {
      rbd: formValue.rbd,
      nombre: formValue.nombre,
      direccion: formValue.direccion,
      direccion_numero: Number(formValue.direccion_numero),
      latitud: formValue.latitud ? Number(formValue.latitud) : undefined,
      longitud: formValue.longitud ? Number(formValue.longitud) : undefined,
      ruralidad: formValue.ruralidad,
      zona_extrema: formValue.zona_extrema,
      estado: formValue.estado,
      fecha_apertura: formatearFecha(formValue.fecha_apertura),
      telefono: formValue.telefono || undefined,
      email: formValue.email || undefined,
      comuna: Number(formValue.comuna),
      modalidad: Number(formValue.modalidad),
      dependencia: formValue.dependencia,
      jornada: formValue.jornada,
      administracion: formValue.administracion,
      financiamiento: formValue.financiamiento,
      capacidad_sala_cuna: formValue.capacidad_sala_cuna ? Number(formValue.capacidad_sala_cuna) : undefined,
      capacidad_medio_menor: formValue.capacidad_medio_menor ? Number(formValue.capacidad_medio_menor) : undefined,
      capacidad_medio_mayor: formValue.capacidad_medio_mayor ? Number(formValue.capacidad_medio_mayor) : undefined,
      capacidad_transicion_menor: formValue.capacidad_transicion_menor ? Number(formValue.capacidad_transicion_menor) : undefined,
      capacidad_transicion_mayor: formValue.capacidad_transicion_mayor ? Number(formValue.capacidad_transicion_mayor) : undefined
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
