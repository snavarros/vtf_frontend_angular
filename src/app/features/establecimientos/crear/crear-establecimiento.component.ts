import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { RegionService } from '../../../core/services/region.service';
import { ProvinciaService } from '../../../core/services/provincia.service';
import { ComunaService } from '../../../core/services/comuna.service';
import { ProgramaService } from '../../../core/services/programa.service';
import { ModalidadService } from '../../../core/services/modalidad.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Region } from '../../../core/models/region.model';
import { Provincia } from '../../../core/models/provincia.model';
import { Comuna } from '../../../core/models/comuna.model';
import { Programa } from '../../../core/models/programa.model';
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
  private readonly regionService = inject(RegionService);
  private readonly provinciaService = inject(ProvinciaService);
  private readonly comunaService = inject(ComunaService);
  private readonly programaService = inject(ProgramaService);
  private readonly modalidadService = inject(ModalidadService);

  formulario!: FormGroup;
  loading = signal(false);
  error = signal('');

  // Datos geográficos
  regiones = signal<Region[]>([]);
  provincias = signal<Provincia[]>([]);
  comunas = signal<Comuna[]>([]);

  // Datos de programas
  programas = signal<Programa[]>([]);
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
      // Selección en cascada: Región → Provincia → Comuna
      region: ['', [Validators.required]],
      provincia: [{ value: '', disabled: true }, [Validators.required]],
      comuna: [{ value: '', disabled: true }, [Validators.required]],
      // Selección en cascada: Programa → Modalidad
      programa: ['', [Validators.required]],
      modalidad: [{ value: '', disabled: true }, [Validators.required]],
      dependencia: ['', [Validators.required]],
      jornada: ['', [Validators.required]],
      administracion: ['', [Validators.required]],
      financiamiento: ['', [Validators.required]]
    });

    // Escuchar cambios en Región para cargar Provincias
    this.formulario.get('region')?.valueChanges.subscribe(regionCodigo => {
      this.onRegionChange(regionCodigo);
    });

    // Escuchar cambios en Provincia para cargar Comunas
    this.formulario.get('provincia')?.valueChanges.subscribe(provinciaId => {
      this.onProvinciaChange(provinciaId);
    });

    // Escuchar cambios en Programa para cargar Modalidades
    this.formulario.get('programa')?.valueChanges.subscribe(programaId => {
      this.onProgramaChange(programaId);
    });

    // Escuchar cambios en Ruralidad para controlar zona_extrema
    this.formulario.get('ruralidad')?.valueChanges.subscribe(ruralidad => {
      this.onRuralidadChange(ruralidad);
    });
  }

  private cargarDatos(): void {
    // Cargar regiones
    this.regionService.getRegiones().subscribe({
      next: (data) => this.regiones.set(data),
      error: (err) => console.error('Error al cargar regiones:', err)
    });

    // Cargar programas
    this.programaService.getProgramas().subscribe({
      next: (data) => this.programas.set(data),
      error: (err) => console.error('Error al cargar programas:', err)
    });
  }

  /**
   * Maneja el cambio de región y carga las provincias correspondientes
   */
  onRegionChange(regionCodigo: any): void {
    // Limpiar provincia y comuna
    this.formulario.patchValue({ provincia: '', comuna: '' });
    this.provincias.set([]);
    this.comunas.set([]);

    if (!regionCodigo || regionCodigo === '') {
      this.formulario.get('provincia')?.disable();
      this.formulario.get('comuna')?.disable();
      return;
    }

    // Convertir a número si es string
    const codigo = typeof regionCodigo === 'string' ? parseInt(regionCodigo, 10) : regionCodigo;

    // Cargar provincias de la región seleccionada
    this.provinciaService.getProvinciasPorRegion(codigo).subscribe({
      next: (data) => {
        this.provincias.set(data);
        this.formulario.get('provincia')?.enable();
      },
      error: (err) => {
        console.error('Error al cargar provincias:', err);
        this.formulario.get('provincia')?.disable();
      }
    });
  }

  /**
   * Maneja el cambio de provincia y carga las comunas correspondientes
   */
  onProvinciaChange(provinciaId: any): void {
    // Limpiar comuna
    this.formulario.patchValue({ comuna: '' });
    this.comunas.set([]);

    if (!provinciaId || provinciaId === '') {
      this.formulario.get('comuna')?.disable();
      return;
    }

    // Convertir a número si es string
    const id = typeof provinciaId === 'string' ? parseInt(provinciaId, 10) : provinciaId;

    // Cargar comunas de la provincia seleccionada
    this.comunaService.getComunasPorProvincia(id).subscribe({
      next: (data) => {
        this.comunas.set(data);
        this.formulario.get('comuna')?.enable();
      },
      error: (err) => {
        console.error('Error al cargar comunas:', err);
        this.formulario.get('comuna')?.disable();
      }
    });
  }

  /**
   * Maneja el cambio de programa y carga las modalidades correspondientes
   */
  onProgramaChange(programaId: any): void {
    // Limpiar modalidad
    this.formulario.patchValue({ modalidad: '' });
    this.modalidades.set([]);

    if (!programaId || programaId === '') {
      this.formulario.get('modalidad')?.disable();
      return;
    }

    // Convertir a número si es string
    const id = typeof programaId === 'string' ? parseInt(programaId, 10) : programaId;

    // Cargar modalidades del programa seleccionado
    this.modalidadService.getModalidadesPorPrograma(id).subscribe({
      next: (data) => {
        this.modalidades.set(data);
        this.formulario.get('modalidad')?.enable();
      },
      error: (err) => {
        console.error('Error al cargar modalidades:', err);
        this.formulario.get('modalidad')?.disable();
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

  onSubmit(): void {
    // Validar manualmente los campos deshabilitados
    const provinciaControl = this.formulario.get('provincia');
    const comunaControl = this.formulario.get('comuna');
    const modalidadControl = this.formulario.get('modalidad');

    // Verificar que los campos deshabilitados tengan valores
    if (!provinciaControl?.value || !comunaControl?.value || !modalidadControl?.value) {
      this.formulario.markAllAsTouched();

      // Marcar los campos deshabilitados como touched para mostrar errores
      if (!provinciaControl?.value) provinciaControl?.markAsTouched();
      if (!comunaControl?.value) comunaControl?.markAsTouched();
      if (!modalidadControl?.value) modalidadControl?.markAsTouched();

      this.error.set('Por favor, completa todos los campos requeridos correctamente');
      return;
    }

    // Validar los demás campos
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.error.set('Por favor, completa todos los campos requeridos correctamente');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    const formValue = this.formulario.getRawValue(); // getRawValue() incluye campos deshabilitados

    // Convertir fecha a formato ISO 8601 (YYYY-MM-DDTHH:MM:SS)
    const formatearFecha = (fecha: string) => {
      return fecha ? `${fecha} 00:00:00` : '';
    };

    const data = {
      codigo: formValue.codigo,
      rbd: formValue.rbd,
      nombre: formValue.nombre,
      direccion: formValue.direccion,
      direccion_numero: Number(formValue.direccion_numero),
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
      capacidad_atencion: 0, // Agregar estos campos según necesites
      capacidad_fisica: 0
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
