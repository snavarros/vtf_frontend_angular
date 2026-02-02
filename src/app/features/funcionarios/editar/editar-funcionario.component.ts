import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { FuncionarioService } from '../../../core/services/funcionario.service';
import { RegionService } from '../../../core/services/region.service';
import { ProvinciaService } from '../../../core/services/provincia.service';
import { ComunaService } from '../../../core/services/comuna.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Region } from '../../../core/models/region.model';
import { Provincia } from '../../../core/models/provincia.model';
import { Comuna } from '../../../core/models/comuna.model';
import { Funcionario } from '../../../core/models/funcionario.model';
import { CustomValidators } from '../../../core/validators/custom-validators';

@Component({
  selector: 'app-editar-funcionario',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, NavbarComponent],
  templateUrl: './editar-funcionario.component.html'
})
export class EditarFuncionarioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly funcionarioService = inject(FuncionarioService);
  private readonly regionService = inject(RegionService);
  private readonly provinciaService = inject(ProvinciaService);
  private readonly comunaService = inject(ComunaService);

  formulario!: FormGroup;
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  funcionarioId = '';

  // Datos de ubicacion
  regiones = signal<Region[]>([]);
  provincias = signal<Provincia[]>([]);
  comunas = signal<Comuna[]>([]);

  ngOnInit(): void {
    this.funcionarioId = this.route.snapshot.paramMap.get('id') || '';
    this.inicializarFormulario();
    this.cargarDatos();
    this.configurarCascadaDirecciones();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      rut: ['', [Validators.required, Validators.maxLength(12), CustomValidators.rut()]],
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      primer_apellido: ['', [Validators.required, Validators.maxLength(100)]],
      segundo_apellido: ['', [Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
      telefono: ['', [Validators.required, Validators.maxLength(20), CustomValidators.telefonoCelular()]],
      direccion: ['', [Validators.required, Validators.maxLength(255)]],
      direccion_numero: ['', [Validators.required, Validators.maxLength(20)]],
      region: ['', [Validators.required]],
      provincia: [{ value: '', disabled: true }, [Validators.required]],
      comuna_id: [{ value: '', disabled: true }, [Validators.required]],
      fecha_nacimiento: ['', [Validators.required]],
      sexo: ['', [Validators.required]],
      nacionalidad: ['', [Validators.required, Validators.maxLength(50)]],
      etnia: ['', [Validators.maxLength(50)]],
      estado_civil: ['', [Validators.required, Validators.maxLength(20)]]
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

  }

  private cargarDatos(): void {
    // Cargar regiones
    this.regionService.getRegiones().subscribe({
      next: (data) => this.regiones.set(data),
      error: (err) => console.error('Error al cargar regiones:', err)
    });

    // Cargar funcionario
    this.funcionarioService.getFuncionario(this.funcionarioId).subscribe({
      next: (funcionario) => {
        this.cargarFormulario(funcionario);
      },
      error: (err) => {
        this.error.set('Error al cargar el funcionario');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  private configurarCascadaDirecciones(): void {
    // Cuando cambia la region, cargar provincias
    this.formulario.get('region')?.valueChanges.subscribe((regionCodigo) => {
      this.onRegionChange(regionCodigo);
    });

    // Cuando cambia la provincia, cargar comunas
    this.formulario.get('provincia')?.valueChanges.subscribe((provinciaId) => {
      this.onProvinciaChange(provinciaId);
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

  private cargarFormulario(funcionario: Funcionario): void {
    // Primero cargar la comuna para obtener su jerarquia
    this.comunaService.getComuna(funcionario.comuna.id).subscribe({
      next: (comuna) => {
        // Cargar provincias de la region
        this.provinciaService.getProvinciasPorRegion(comuna.provincia.region.codigo).subscribe({
          next: (provincias) => {
            this.provincias.set(provincias);
            this.formulario.get('provincia')?.enable();

            // Cargar comunas de la provincia
            this.comunaService.getComunasPorProvincia(comuna.provincia.id).subscribe({
              next: (comunas) => {
                this.comunas.set(comunas);
                this.formulario.get('comuna_id')?.enable();               

                // Establecer valores del formulario
                this.formulario.patchValue({
                  rut: funcionario.rut,
                  nombre: funcionario.nombre,
                  primer_apellido: funcionario.primer_apellido,
                  segundo_apellido: funcionario.segundo_apellido,
                  email: funcionario.email,
                  telefono: funcionario.telefono,
                  direccion: funcionario.direccion,
                  direccion_numero: funcionario.direccion_numero,
                  region: comuna.provincia.region.codigo,
                  provincia: comuna.provincia.id,
                  comuna_id: Number(funcionario.comuna.id),
                  fecha_nacimiento: funcionario.fecha_nacimiento,
                  sexo: funcionario.sexo,
                  nacionalidad: funcionario.nacionalidad?.[0] || '',
                  etnia: funcionario.etnia,
                  estado_civil: funcionario.estado_civil
                }, { emitEvent: false }); // Esto evita que columna sea sobreescribida

                this.loading.set(false);
              }
            });
          }
        });
      },
      error: (err) => {
        this.error.set('Error al cargar la informacion de ubicacion');
        this.loading.set(false);
        console.error('Error:', err);
      }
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

    const formValue = this.formulario.getRawValue();
    const data = {
      rut: formValue.rut,
      nombre: formValue.nombre,
      primer_apellido: formValue.primer_apellido,
      segundo_apellido: formValue.segundo_apellido || null,
      email: formValue.email,
      telefono: formValue.telefono,
      direccion: formValue.direccion,
      direccion_numero: formValue.direccion_numero,
      comuna_id: Number(formValue.comuna_id),
      fecha_nacimiento: formValue.fecha_nacimiento,
      sexo: formValue.sexo,
      nacionalidad: formValue.nacionalidad ? [formValue.nacionalidad] : [],
      etnia: formValue.etnia || null,
      estado_civil: formValue.estado_civil
    };

    this.funcionarioService.actualizarFuncionario(this.funcionarioId, data).subscribe({
      next: () => {
        this.router.navigate(['/funcionarios']);
      },
      error: (err) => {
        this.error.set('Error al actualizar el funcionario. Por favor, intenta nuevamente.');
        this.saving.set(false);
        console.error('Error:', err);
      }
    });
  }
}
