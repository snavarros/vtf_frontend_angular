import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FuncionarioService } from '../../../core/services/funcionario.service';
import { RegionService } from '../../../core/services/region.service';
import { ProvinciaService } from '../../../core/services/provincia.service';
import { ComunaService } from '../../../core/services/comuna.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Region } from '../../../core/models/region.model';
import { Provincia } from '../../../core/models/provincia.model';
import { Comuna } from '../../../core/models/comuna.model';
import { CustomValidators } from '../../../core/validators/custom-validators';

@Component({
  selector: 'app-crear-funcionario',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './crear-funcionario.component.html'
})
export class CrearFuncionarioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly funcionarioService = inject(FuncionarioService);
  private readonly regionService = inject(RegionService);
  private readonly provinciaService = inject(ProvinciaService);
  private readonly comunaService = inject(ComunaService);

  formulario!: FormGroup;
  loading = signal(false);
  error = signal('');

  regiones = signal<Region[]>([]);
  provincias = signal<Provincia[]>([]);
  comunas = signal<Comuna[]>([]);

  ngOnInit(): void {
    this.inicializarFormulario();
    this.cargarDatos();
    this.cargarRutDesdeUrl();
  }

  private cargarRutDesdeUrl(): void {
    const rut = this.route.snapshot.queryParamMap.get('rut');
    if (rut) {
      this.formulario.patchValue({ rut });
    }
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      rut: ['', [Validators.required, Validators.maxLength(12), CustomValidators.rut()]],
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      primer_apellido: ['', [Validators.required, Validators.maxLength(100)]],
      segundo_apellido: [''],
      email: ['', [Validators.required, Validators.email]],
      telefono: ['', [Validators.required,CustomValidators.telefonoCelular()]],
      direccion: ['', [Validators.required]],
      direccion_numero: ['', [Validators.required, Validators.min(0)]],
      region: ['', [Validators.required]],
      provincia: [{ value: '', disabled: true }, [Validators.required]],
      comuna_id: [{ value: '', disabled: true }, [Validators.required]],
      fecha_nacimiento: [''],
      sexo: ['', [Validators.required]],
      nacionalidad: [''],
      etnia: [''],
      estado_civil: ['']
    });

    this.formulario.get('rut')?.valueChanges.subscribe(value => {
      const formatted = CustomValidators.formatearRut(value);
      if (value !== formatted) {
        this.formulario.get('rut')?.setValue(formatted, { emitEvent: false });
      }
    });

    this.formulario.get('telefono')?.valueChanges.subscribe(value => {
      const formatted = CustomValidators.formatearTelefono(value);
      if (value !== formatted) {
        this.formulario.get('telefono')?.setValue(formatted, { emitEvent: false });
      }
    });

   

    this.formulario.get('region')?.valueChanges.subscribe(regionCodigo => {
      this.onRegionChange(regionCodigo);
    });

    this.formulario.get('provincia')?.valueChanges.subscribe(provinciaId => {
      this.onProvinciaChange(provinciaId);
    });
  }

  private cargarDatos(): void {
    this.regionService.getRegiones().subscribe({
      next: (data) => this.regiones.set(data),
      error: (err) => console.error('Error al cargar regiones:', err)
    });
  }

  onRegionChange(regionCodigo: any): void {
    this.formulario.patchValue({ provincia: '', comuna_id: '' });
    this.provincias.set([]);
    this.comunas.set([]);

    if (!regionCodigo || regionCodigo === '') {
      this.formulario.get('provincia')?.disable();
      this.formulario.get('comuna_id')?.disable();
      return;
    }

    const codigo = typeof regionCodigo === 'string' ? parseInt(regionCodigo, 10) : regionCodigo;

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

  onProvinciaChange(provinciaId: any): void {
    this.formulario.patchValue({ comuna_id: '' });
    this.comunas.set([]);

    if (!provinciaId || provinciaId === '') {
      this.formulario.get('comuna_id')?.disable();
      return;
    }

    const id = typeof provinciaId === 'string' ? parseInt(provinciaId, 10) : provinciaId;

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

  onSubmit(): void {
    const provinciaControl = this.formulario.get('provincia');
    const comunaControl = this.formulario.get('comuna_id');

    if (!provinciaControl?.value || !comunaControl?.value) {
      this.formulario.markAllAsTouched();
      if (!provinciaControl?.value) provinciaControl?.markAsTouched();
      if (!comunaControl?.value) comunaControl?.markAsTouched();
      this.error.set('Por favor, completa todos los campos requeridos correctamente');
      return;
    }

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.error.set('Por favor, completa todos los campos requeridos correctamente');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    const formValue = this.formulario.getRawValue();

    const data = {
      rut: formValue.rut,
      nombre: formValue.nombre,
      primer_apellido: formValue.primer_apellido,
      segundo_apellido: formValue.segundo_apellido || null,
      email: formValue.email,
      telefono: formValue.telefono || null,
      direccion: formValue.direccion,
      direccion_numero: Number(formValue.direccion_numero),
      comuna_id: Number(formValue.comuna_id),
      fecha_nacimiento: formValue.fecha_nacimiento || null,
      sexo: formValue.sexo,
      nacionalidad: formValue.nacionalidad ? [formValue.nacionalidad] : [],
      etnia: formValue.etnia || null,
      estado_civil: formValue.estado_civil || null
    };

    this.funcionarioService.crearFuncionario(data).subscribe({
      next: () => {
        this.router.navigate(['/funcionarios']);
      },
      error: (err) => {
        this.error.set('Error al crear el funcionario. Por favor, intenta nuevamente.');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/funcionarios']);
  }
}
