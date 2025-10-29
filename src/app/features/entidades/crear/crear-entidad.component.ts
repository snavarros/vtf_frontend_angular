import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { EntidadService } from '../../../core/services/entidad.service';
import { RegionService } from '../../../core/services/region.service';
import { ProvinciaService } from '../../../core/services/provincia.service';
import { ComunaService } from '../../../core/services/comuna.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Region } from '../../../core/models/region.model';
import { Provincia } from '../../../core/models/provincia.model';
import { Comuna } from '../../../core/models/comuna.model';
import { TipoEntidad } from '../../../core/models/entidad.model';
import { CustomValidators } from '../../../core/validators/custom-validators';
import { RutFormatDirective } from '../../../core/directives/rut-format.directive';

@Component({
  selector: 'app-crear-entidad',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './crear-entidad.component.html'
})
export class CrearEntidadComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly entidadService = inject(EntidadService);
  private readonly regionService = inject(RegionService);
  private readonly provinciaService = inject(ProvinciaService);
  private readonly comunaService = inject(ComunaService);

  formulario!: FormGroup;
  loading = signal(false);
  error = signal('');

  // Datos geográficos
  regiones = signal<Region[]>([]);
  provincias = signal<Provincia[]>([]);
  comunas = signal<Comuna[]>([]);

  tiposEntidad: { value: TipoEntidad; label: string }[] = [
    { value: 'ONG', label: 'ONG' },
    { value: 'Municipalidad', label: 'Municipalidad' },
    { value: 'Corporacion Municipal', label: 'Corporación Municipal' },
    { value: 'Universidad Privada', label: 'Universidad Privada' },
    { value: 'SLEP', label: 'SLEP' },
    { value: 'Universidad Estatal', label: 'Universidad Estatal' }
  ];

  ngOnInit(): void {
    this.inicializarFormulario();
    this.cargarDatos();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      rut: ['', [Validators.required, Validators.maxLength(12), CustomValidators.rut()]],
      nombre: ['', [Validators.required, Validators.maxLength(255)]],
      tipo: ['', [Validators.required]],
      // Selección en cascada: Región → Provincia → Comuna
      region: ['', [Validators.required]],
      provincia: [{ value: '', disabled: true }, [Validators.required]],
      comuna_id: [{ value: '', disabled: true }, [Validators.required]],
      rut_representante: ['', [Validators.required, Validators.maxLength(12), CustomValidators.rut()]],
      nombre_representante: ['', [Validators.required, Validators.maxLength(255)]],
      email_representante: this.fb.array([this.fb.control('', [Validators.required, Validators.email])]),
      telefono_representante: this.fb.array([this.fb.control('', [Validators.required, CustomValidators.telefonoCelular()])]),
      activa: [true, [Validators.required]]
    });

    this.formulario.get('rut')?.valueChanges.subscribe(value => {
      const formatted = CustomValidators.formatearRut(value);
      if (value !== formatted) {
        this.formulario.get('rut')?.setValue(formatted, { emitEvent: false });
      }
    });

    this.formulario.get('rut_representante')?.valueChanges.subscribe(value => {
      const formatted = CustomValidators.formatearRut(value);
      if (value !== formatted) {
        this.formulario.get('rut_representante')?.setValue(formatted, { emitEvent: false });
      }
    });

    this.formulario.get('telefono_representante')?.valueChanges.subscribe(value => {
      const formatted = CustomValidators.formatearTelefono(value);
      if (value !== formatted) {
        this.formulario.get('telefono_representante')?.setValue(formatted, { emitEvent: false });
      }
    });

    // Escuchar cambios en Región para cargar Provincias
    this.formulario.get('region')?.valueChanges.subscribe(regionCodigo => {
      this.onRegionChange(regionCodigo);
    });

    // Escuchar cambios en Provincia para cargar Comunas
    this.formulario.get('provincia')?.valueChanges.subscribe(provinciaId => {
      this.onProvinciaChange(provinciaId);
    });
  }

  private cargarDatos(): void {
    // Cargar regiones
    this.regionService.getRegiones().subscribe({
      next: (data) => this.regiones.set(data),
      error: (err) => console.error('Error al cargar regiones:', err)
    });
  }

  /**
   * Maneja el cambio de región y carga las provincias correspondientes
   */
  onRegionChange(regionCodigo: any): void {
    // Limpiar provincia y comuna
    this.formulario.patchValue({ provincia: '', comuna_id: '' });
    this.provincias.set([]);
    this.comunas.set([]);

    if (!regionCodigo || regionCodigo === '') {
      this.formulario.get('provincia')?.disable();
      this.formulario.get('comuna_id')?.disable();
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
    this.formulario.patchValue({ comuna_id: '' });
    this.comunas.set([]);

    if (!provinciaId || provinciaId === '') {
      this.formulario.get('comuna_id')?.disable();
      return;
    }

    // Convertir a número si es string
    const id = typeof provinciaId === 'string' ? parseInt(provinciaId, 10) : provinciaId;

    // Cargar comunas de la provincia seleccionada
    this.comunaService.getComunasPorProvincia(id).subscribe({
      next: (data) => {
        this.comunas.set(data);
        this.formulario.get('comuna_id')?.enable();
      },
      error: (err) => {
        console.error('Error al cargar comunas:', err);
        this.formulario.get('comuna_id')?.disable();
      }
    });
  }

  // Getters para FormArrays
  get emailsRepresentante(): FormArray {
    return this.formulario.get('email_representante') as FormArray;
  }

  get telefonosRepresentante(): FormArray {
    return this.formulario.get('telefono_representante') as FormArray;
  }

  // Métodos para emails
  agregarEmail(): void {
    this.emailsRepresentante.push(this.fb.control('', [Validators.required, Validators.email]));
  }

  eliminarEmail(index: number): void {
    if (this.emailsRepresentante.length > 1) {
      this.emailsRepresentante.removeAt(index);
    }
  }

  // Métodos para teléfonos
  agregarTelefono(): void {
    this.telefonosRepresentante.push(this.fb.control('', [Validators.required, CustomValidators.telefonoCelular()]));
  }

  eliminarTelefono(index: number): void {
    if (this.telefonosRepresentante.length > 1) {
      this.telefonosRepresentante.removeAt(index);
    }
  }

  onSubmit(): void {
    // Validar manualmente los campos deshabilitados
    const provinciaControl = this.formulario.get('provincia');
    const comunaControl = this.formulario.get('comuna_id');

    // Verificar que los campos deshabilitados tengan valores
    if (!provinciaControl?.value || !comunaControl?.value) {
      this.formulario.markAllAsTouched();

      // Marcar los campos deshabilitados como touched para mostrar errores
      if (!provinciaControl?.value) provinciaControl?.markAsTouched();
      if (!comunaControl?.value) comunaControl?.markAsTouched();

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

    const data = {
      rut: formValue.rut,
      nombre: formValue.nombre,
      tipo: formValue.tipo,
      comuna_id: Number(formValue.comuna_id),
      rut_representante: formValue.rut_representante,
      nombre_representante: formValue.nombre_representante,
      email_representante: formValue.email_representante.filter((e: string) => e.trim() !== ''),
      telefono_representante: formValue.telefono_representante.filter((t: string) => t.trim() !== ''),
      activa: formValue.activa
    };

    this.entidadService.crearEntidad(data).subscribe({
      next: () => {
        this.router.navigate(['/entidades']);
      },
      error: (err) => {
        this.error.set('Error al crear la entidad. Por favor, intenta nuevamente.');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/entidades']);
  }
}
