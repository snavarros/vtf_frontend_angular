import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';
import { UsuarioService } from '../../../core/services/usuario.service';
import { RegionService } from '../../../core/services/region.service';
import { ProgramaService } from '../../../core/services/programa.service';
import { EntidadService } from '../../../core/services/entidad.service';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { CustomValidators } from '../../../core/validators/custom-validators';
import { RolDisponible } from '../../../core/models/usuario.model';
import { Region } from '../../../core/models/region.model';
import { Programa } from '../../../core/models/programa.model';
import { EntidadRegional } from '../../../core/models/entidad.model';
import { EstablecimientoAutocomplete } from '../../../core/models/establecimiento-autocomplete.model';

@Component({
  selector: 'app-editar-usuario',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './editar-usuario.component.html'
})
export class EditarUsuarioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly usuarioService = inject(UsuarioService);
  private readonly regionService = inject(RegionService);
  private readonly programaService = inject(ProgramaService);
  private readonly entidadService = inject(EntidadService);
  private readonly establecimientoService = inject(EstablecimientoService);
  private readonly notificationService = inject(NotificationService);

  formulario!: FormGroup;
  loading = signal(true);
  saving = signal(false);
  rolesDisponibles = signal<RolDisponible[]>([]);
  regiones = signal<Region[]>([]);
  programas = signal<Programa[]>([]);
  entidadesRegionales = signal<EntidadRegional[]>([]);
  usuarioId = '';

  // Autocomplete de establecimientos
  establecimientosBuscados = signal<EstablecimientoAutocomplete[]>([]);
  mostrarAutocompleteEstablecimiento = signal(false);
  busquedaEstablecimiento$ = new Subject<string>();

  // Autocomplete de entidades regionales
  entidadesRegionalesFiltradas = signal<EntidadRegional[]>([]);
  mostrarAutocompleteEntidad = signal(false);
  busquedaEntidad$ = new Subject<string>();

  ngOnInit(): void {
    this.usuarioId = this.route.snapshot.paramMap.get('id') || '';
    this.inicializarFormulario();
    this.cargarRegiones();
    this.cargarProgramas();
    this.cargarEntidadesRegionales();
    this.configurarAutocompletes();
    this.cargarDatos();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      rut: ['', [Validators.required, Validators.maxLength(12), CustomValidators.rut()]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.minLength(8)]],
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      primer_apellido: ['', [Validators.required, Validators.maxLength(100)]],
      segundo_apellido: ['', [Validators.maxLength(100)]],
      telefono: ['', [Validators.required, Validators.maxLength(20)]],
      rol_id: ['', [Validators.required]],
      region_id: [null],
      programa_id: [null],
      entidad_id: [null],
      establecimiento_codigo: [null],
      activo: [true, [Validators.required]]
    });

    // Formatear RUT automáticamente
    this.formulario.get('rut')?.valueChanges.subscribe(value => {
      const formatted = CustomValidators.formatearRut(value);
      if (value !== formatted) {
        this.formulario.get('rut')?.setValue(formatted, { emitEvent: false });
      }
    });
  }

  private cargarRegiones(): void {
    this.regionService.getRegiones().subscribe({
      next: (regiones) => {
        this.regiones.set(regiones);
      },
      error: (err) => {
        console.error('Error al cargar regiones:', err);
      }
    });
  }

  private cargarProgramas(): void {
    this.programaService.getProgramas().subscribe({
      next: (programas) => {
        this.programas.set(programas);
      },
      error: (err) => {
        console.error('Error al cargar programas:', err);
      }
    });
  }

  private cargarEntidadesRegionales(): void {
    this.entidadService.getEntidadesRegionales().subscribe({
      next: (entidadesRegionales) => {
        this.entidadesRegionales.set(entidadesRegionales);
      },
      error: (err) => {
        console.error('Error al cargar entidades regionales:', err);
      }
    });
  }

  private configurarAutocompletes(): void {
    // Autocomplete para establecimientos
    this.busquedaEstablecimiento$.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(termino => {
        if (termino.trim().length < 2) {
          return of([]);
        }
        return this.establecimientoService.buscarEstablecimientos(termino, 10);
      })
    ).subscribe({
      next: (resultados) => {
        this.establecimientosBuscados.set(resultados);
        this.mostrarAutocompleteEstablecimiento.set(resultados.length > 0);
      },
      error: (err) => {
        console.error('Error en búsqueda de establecimientos:', err);
        this.establecimientosBuscados.set([]);
      }
    });

    // Autocomplete para entidades regionales
    this.busquedaEntidad$.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(termino => {
      if (termino.trim().length < 2) {
        this.entidadesRegionalesFiltradas.set([]);
        this.mostrarAutocompleteEntidad.set(false);
        return;
      }

      const terminoLower = termino.toLowerCase();
      // Limpiar RUT para búsqueda (sin puntos ni guiones)
      const terminoRutLimpio = termino.replace(/\./g, '').replace(/-/g, '');

      const filtradas = this.entidadesRegionales().filter(er => {
        const rutLimpio = er.entidad.rut.replace(/\./g, '').replace(/-/g, '');
        return er.entidad.nombre.toLowerCase().includes(terminoLower) ||
               er.entidad.rut.includes(termino) ||
               rutLimpio.includes(terminoRutLimpio) ||
               er.region.nombre.toLowerCase().includes(terminoLower);
      }).slice(0, 10);

      this.entidadesRegionalesFiltradas.set(filtradas);
      this.mostrarAutocompleteEntidad.set(filtradas.length > 0);
    });
  }

  private cargarDatos(): void {
    // Cargar roles
    this.usuarioService.getRoles().subscribe({
      next: (data) => this.rolesDisponibles.set(data),
      error: (err) => console.error('Error al cargar roles:', err)
    });

    // Cargar usuario
    this.usuarioService.getUsuario(this.usuarioId).subscribe({
      next: (usuario) => {
        this.formulario.patchValue({
          rut: usuario.rut,
          email: usuario.email,
          nombre: usuario.nombre,
          primer_apellido: usuario.primer_apellido,
          segundo_apellido: usuario.segundo_apellido,
          telefono: usuario.telefono,
          rol_id: usuario.rol.id,
          region_id: usuario.scope.region_id,
          programa_id: usuario.scope.programa_id,
          entidad_id: usuario.scope.entidad_id,
          establecimiento_codigo: usuario.scope.establecimiento_codigo,
          activo: usuario.activo
        });
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error al cargar usuario:', err);
        this.notificationService.error('Error', 'No se pudo cargar el usuario');
        this.router.navigate(['/usuarios']);
      }
    });
  }

  guardar(): void {
    if (this.formulario.invalid) {
      Object.keys(this.formulario.controls).forEach(key => {
        this.formulario.get(key)?.markAsTouched();
      });
      this.notificationService.warning('Formulario inválido', 'Por favor completa todos los campos obligatorios');
      return;
    }

    this.saving.set(true);

    const formValue = this.formulario.value;
    const request = {
      rut: formValue.rut,
      email: formValue.email,
      password: formValue.password || null,
      nombre: formValue.nombre,
      primer_apellido: formValue.primer_apellido,
      segundo_apellido: formValue.segundo_apellido || null,
      telefono: formValue.telefono,
      rol_id: Number(formValue.rol_id),
      region_id: formValue.region_id ? Number(formValue.region_id) : null,
      programa_id: formValue.programa_id ? Number(formValue.programa_id) : null,
      entidad_id: formValue.entidad_id || null,
      establecimiento_codigo: formValue.establecimiento_codigo || null,
      activo: formValue.activo
    };

    this.usuarioService.actualizarUsuario(this.usuarioId, request).subscribe({
      next: () => {
        this.notificationService.success('Usuario actualizado', 'El usuario ha sido actualizado correctamente');
        this.router.navigate(['/usuarios']);
      },
      error: (err) => {
        this.saving.set(false);
        console.error('Error al actualizar usuario:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/usuarios']);
  }

  // Métodos para autocomplete de establecimientos
  onEstablecimientoInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const valor = input.value;
    this.busquedaEstablecimiento$.next(valor);
  }

  seleccionarEstablecimiento(establecimiento: EstablecimientoAutocomplete): void {
    this.formulario.patchValue({ establecimiento_codigo: establecimiento.codigo });
    this.mostrarAutocompleteEstablecimiento.set(false);
    this.establecimientosBuscados.set([]);
  }

  limpiarEstablecimiento(): void {
    this.formulario.patchValue({ establecimiento_codigo: null });
    this.mostrarAutocompleteEstablecimiento.set(false);
    this.establecimientosBuscados.set([]);
  }

  // Métodos para autocomplete de entidades regionales
  onEntidadInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const valor = input.value;
    this.busquedaEntidad$.next(valor);
  }

  seleccionarEntidadRegional(entidadRegional: EntidadRegional): void {
    this.formulario.patchValue({ entidad_id: entidadRegional.id });
    this.mostrarAutocompleteEntidad.set(false);
    this.entidadesRegionalesFiltradas.set([]);
  }

  limpiarEntidad(): void {
    this.formulario.patchValue({ entidad_id: null });
    this.mostrarAutocompleteEntidad.set(false);
    this.entidadesRegionalesFiltradas.set([]);
  }

  getEstablecimientoSeleccionado(): string {
    const codigo = this.formulario.get('establecimiento_codigo')?.value;
    if (!codigo) return '';
    const establecimiento = this.establecimientosBuscados().find(e => e.codigo === codigo);
    return establecimiento ? `${establecimiento.codigo} - ${establecimiento.nombre}` : codigo;
  }

  getEntidadSeleccionada(): string {
    const id = this.formulario.get('entidad_id')?.value;
    if (!id) return '';
    const entidadRegional = this.entidadesRegionales().find(er => er.id === id);
    return entidadRegional ? `${entidadRegional.entidad.nombre} - ${entidadRegional.region.nombre}` : id;
  }

  hasError(field: string): boolean {
    const control = this.formulario.get(field);
    return !!(control && control.invalid && control.touched);
  }

  getErrorMessage(field: string): string {
    const control = this.formulario.get(field);
    if (!control || !control.errors) return '';

    if (control.errors['required']) return 'Este campo es obligatorio';
    if (control.errors['email']) return 'Email inválido';
    if (control.errors['rut']) return control.errors['rut'].message;
    if (control.errors['minlength']) {
      const minLength = control.errors['minlength'].requiredLength;
      return `Mínimo ${minLength} caracteres`;
    }
    if (control.errors['maxlength']) {
      const maxLength = control.errors['maxlength'].requiredLength;
      return `Máximo ${maxLength} caracteres`;
    }

    return 'Campo inválido';
  }
}
