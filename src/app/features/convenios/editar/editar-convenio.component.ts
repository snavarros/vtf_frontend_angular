import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ConvenioService } from '../../../core/services/convenio.service';
import { EntidadService } from '../../../core/services/entidad.service';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { EntidadRegional } from '../../../core/models/entidad.model';
import { Establecimiento } from '../../../core/models/establecimiento.model';
import { Convenio } from '../../../core/models/convenio.model';

@Component({
  selector: 'app-editar-convenio',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './editar-convenio.component.html',
  styleUrl: './editar-convenio.component.css'
})
export class EditarConvenioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly convenioService = inject(ConvenioService);
  private readonly entidadService = inject(EntidadService);
  private readonly establecimientoService = inject(EstablecimientoService);

  formulario!: FormGroup;
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  id = '';

  // Datos completos (para filtrado)
  private entidadesRegionalesCompletas: EntidadRegional[] = [];
  private establecimientosCompletos: Establecimiento[] = [];

  // Datos filtrados para autocomplete
  entidadesRegionalesFiltradas = signal<EntidadRegional[]>([]);
  establecimientosFiltrados = signal<Establecimiento[]>([]);

  // Items seleccionados
  entidadRegionalSeleccionada = signal<EntidadRegional | null>(null);
  establecimientoSeleccionado = signal<Establecimiento | null>(null);

  // Visibilidad de autocomplete
  mostrarAutocompleteEntidad = signal(false);
  mostrarAutocompleteEstablecimiento = signal(false);

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    this.inicializarFormulario();
    this.configurarAutocomplete();
    this.cargarDatos();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      entidad_regional_id: ['', [Validators.required]],
      entidad_regional_busqueda: [''],
      establecimiento_codigo: ['', [Validators.required]],
      establecimiento_busqueda: [''],
      fecha_inicio: ['', [Validators.required]],
      fecha_termino: [''],
      activo: [true, [Validators.required]]
    });
  }

  private configurarAutocomplete(): void {
    // Autocomplete para Entidad Regional
    this.formulario.get('entidad_regional_busqueda')?.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(valor => this.buscarEntidadesRegionales(valor));

    // Autocomplete para Establecimiento
    this.formulario.get('establecimiento_busqueda')?.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(valor => this.buscarEstablecimientos(valor));
  }

  private cargarDatos(): void {
    // Cargar entidades regionales
    this.entidadService.getEntidadesRegionales({ activa: true }).subscribe({
      next: (response) => {
        this.entidadesRegionalesCompletas = response.data;
      },
      error: (err) => console.error('Error al cargar entidades regionales:', err)
    });

    // Cargar establecimientos
    this.establecimientoService.getEstablecimientos().subscribe({
      next: (response) => {
        this.establecimientosCompletos = response.data;
      },
      error: (err) => console.error('Error al cargar establecimientos:', err)
    });

    // Cargar convenio
    this.convenioService.getConvenio(this.id).subscribe({
      next: (convenio) => {
        this.cargarFormulario(convenio);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar el convenio');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  private cargarFormulario(convenio: Convenio): void {
    // Extraer solo la fecha (YYYY-MM-DD)
    const fechaInicio = convenio.fecha_inicio.split('T')[0];
    const fechaTermino = convenio.fecha_termino ? convenio.fecha_termino.split('T')[0] : '';

    // Establecer entidad regional seleccionada
    this.entidadRegionalSeleccionada.set(convenio.entidad_regional);

    // Establecer establecimiento seleccionado
    this.establecimientoSeleccionado.set(convenio.establecimiento);

    this.formulario.patchValue({
      entidad_regional_id: convenio.entidad_regional.id,
      entidad_regional_busqueda: `${convenio.entidad_regional.entidad.rut} - ${convenio.entidad_regional.entidad.nombre} - ${convenio.entidad_regional.region.nombre}`,
      establecimiento_codigo: convenio.establecimiento.codigo,
      establecimiento_busqueda: `${convenio.establecimiento.codigo} - ${convenio.establecimiento.nombre}`,
      fecha_inicio: fechaInicio,
      fecha_termino: fechaTermino,
      activo: convenio.activo
    });
  }

  buscarEntidadesRegionales(termino: string): void {
    if (!termino || termino.trim().length < 2) {
      this.entidadesRegionalesFiltradas.set([]);
      this.mostrarAutocompleteEntidad.set(false);
      return;
    }

    const filtrados = this.entidadesRegionalesCompletas.filter(ent =>
      ent.entidad.rut.toLowerCase().includes(termino.toLowerCase()) ||
      ent.entidad.nombre.toLowerCase().includes(termino.toLowerCase()) ||
      ent.region.nombre.toLowerCase().includes(termino.toLowerCase())
    ).slice(0, 15);

    this.entidadesRegionalesFiltradas.set(filtrados);
    this.mostrarAutocompleteEntidad.set(filtrados.length > 0);
  }

  buscarEstablecimientos(termino: string): void {
    if (!termino || termino.trim().length < 2) {
      this.establecimientosFiltrados.set([]);
      this.mostrarAutocompleteEstablecimiento.set(false);
      return;
    }

    const filtrados = this.establecimientosCompletos.filter(est =>
      est.codigo.toLowerCase().includes(termino.toLowerCase()) ||
      est.nombre.toLowerCase().includes(termino.toLowerCase())
    ).slice(0, 15);

    this.establecimientosFiltrados.set(filtrados);
    this.mostrarAutocompleteEstablecimiento.set(filtrados.length > 0);
  }

  seleccionarEntidadRegional(entidad: EntidadRegional): void {
    this.entidadRegionalSeleccionada.set(entidad);
    this.formulario.patchValue({
      entidad_regional_id: entidad.id,
      entidad_regional_busqueda: `${entidad.entidad.rut} - ${entidad.entidad.nombre} - ${entidad.region.nombre}`
    });
    this.mostrarAutocompleteEntidad.set(false);
  }

  seleccionarEstablecimiento(establecimiento: Establecimiento): void {
    this.establecimientoSeleccionado.set(establecimiento);
    this.formulario.patchValue({
      establecimiento_codigo: establecimiento.codigo,
      establecimiento_busqueda: `${establecimiento.codigo} - ${establecimiento.nombre}`
    });
    this.mostrarAutocompleteEstablecimiento.set(false);
  }

  limpiarEntidadRegional(): void {
    this.entidadRegionalSeleccionada.set(null);
    this.formulario.patchValue({
      entidad_regional_id: '',
      entidad_regional_busqueda: ''
    });
    this.entidadesRegionalesFiltradas.set([]);
  }

  limpiarEstablecimiento(): void {
    this.establecimientoSeleccionado.set(null);
    this.formulario.patchValue({
      establecimiento_codigo: '',
      establecimiento_busqueda: ''
    });
    this.establecimientosFiltrados.set([]);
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

    const data = {
      entidad_regional_id: formValue.entidad_regional_id,
      establecimiento_codigo: formValue.establecimiento_codigo,
      fecha_inicio: formValue.fecha_inicio,
      fecha_termino: formValue.fecha_termino || null,
      activo: formValue.activo
    };

    this.convenioService.actualizarConvenio(this.id, data).subscribe({
      next: () => {
        this.router.navigate(['/convenios']);
      },
      error: (err) => {
        this.error.set('Error al actualizar el convenio. Por favor, intenta nuevamente.');
        this.saving.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/convenios']);
  }
}
