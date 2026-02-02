import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { ContratoService } from '../../../core/services/contrato.service';
import { FuncionarioService } from '../../../core/services/funcionario.service';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { EntidadService } from '../../../core/services/entidad.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { RutFormatDirective } from '../../../core/directives/rut-format.directive';
import { Funcionario } from '../../../core/models/funcionario.model';
import { Establecimiento } from '../../../core/models/establecimiento.model';
import { EntidadRegional } from '../../../core/models/entidad.model';
import { TipoContrato, Contrato } from '../../../core/models/contrato.model';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-editar-contrato',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, NavbarComponent, RutFormatDirective],
  templateUrl: './editar-contrato.component.html'
})
export class EditarContratoComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly contratoService = inject(ContratoService);
  private readonly funcionarioService = inject(FuncionarioService);
  private readonly establecimientoService = inject(EstablecimientoService);
  private readonly entidadService = inject(EntidadService);

  formulario!: FormGroup;
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  contratoId = '';

  // Datos completos (para filtrado local)
  private establecimientosCompletos: Establecimiento[] = [];
  private entidadesRegionalesCompletas: EntidadRegional[] = [];

  // Autocomplete funcionario
  funcionariosFiltrados = signal<Funcionario[]>([]);
  funcionarioSeleccionado = signal<Funcionario | null>(null);
  mostrarAutocompleteFuncionario = signal(false);

  // Autocomplete establecimiento
  establecimientosFiltrados = signal<Establecimiento[]>([]);
  establecimientoSeleccionado = signal<Establecimiento | null>(null);
  mostrarAutocompleteEstablecimiento = signal(false);

  // Autocomplete entidad regional
  entidadesRegionalesFiltradas = signal<EntidadRegional[]>([]);
  entidadRegionalSeleccionada = signal<EntidadRegional | null>(null);
  mostrarAutocompleteEntidad = signal(false);

  // Estado de búsqueda de funcionario
  buscandoFuncionario = signal(false);
  funcionarioNoEncontrado = signal(false);
  rutBuscado = signal('');

  tiposContrato: TipoContrato[] = ['Indefinido', 'Plazo Fijo', 'Honorarios', 'Reemplazo'];

  ngOnInit(): void {
    this.contratoId = this.route.snapshot.paramMap.get('id') || '';
    this.inicializarFormulario();
    this.cargarDatos();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      funcionario_id: ['', [Validators.required]],
      funcionario_busqueda: [''],
      establecimiento_codigo: ['', [Validators.required]],
      establecimiento_busqueda: [''],
      entidad_regional_id: ['', [Validators.required]],
      entidad_regional_busqueda: [''],
      fecha_inicio: ['', [Validators.required]],
      fecha_termino: [''],
      hora_inicio: ['', [Validators.required]],
      hora_termino: ['', [Validators.required]],
      remuneracion_contractual: ['', [Validators.required, Validators.min(0)]],
      tipo_contrato: ['', [Validators.required]],
      cargo: ['', [Validators.required]],
      jornada_horas: ['', [Validators.required, Validators.min(0), Validators.max(44)]],
      activo: [true, [Validators.required]]
    });

    // Setup autocomplete for Funcionario
    this.formulario.get('funcionario_busqueda')?.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(valor => this.buscarFuncionarios(valor));

    // Setup autocomplete for Establecimiento
    this.formulario.get('establecimiento_busqueda')?.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(valor => this.buscarEstablecimientos(valor));

    // Setup autocomplete for Entidad Regional
    this.formulario.get('entidad_regional_busqueda')?.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(valor => this.buscarEntidadesRegionales(valor));
  }

  private cargarDatos(): void {
    // Cargar establecimientos
    this.establecimientoService.getEstablecimientos().subscribe({
      next: (response) => {
        this.establecimientosCompletos = response.data;
      },
      error: (err) => console.error('Error al cargar establecimientos:', err)
    });

    // Cargar entidades regionales
    this.entidadService.getEntidadesRegionales({ activa: true }).subscribe({
      next: (response) => {
        this.entidadesRegionalesCompletas = response.data;
      },
      error: (err) => console.error('Error al cargar entidades regionales:', err)
    });

    // Cargar contrato
    this.contratoService.getContrato(this.contratoId).subscribe({
      next: (contrato) => {
        this.cargarFormulario(contrato);
      },
      error: (err) => {
        this.error.set('Error al cargar el contrato');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  private cargarFormulario(contrato: Contrato): void {
    const funcionario = contrato.funcionario;
    const establecimiento = contrato.establecimiento;
    const entidadRegional = contrato.entidad_regional;

    this.funcionarioSeleccionado.set(funcionario as Funcionario);
    this.establecimientoSeleccionado.set(establecimiento as Establecimiento);
    this.entidadRegionalSeleccionada.set(entidadRegional as EntidadRegional);

    this.formulario.patchValue({
      funcionario_id: contrato.funcionario.id,
      funcionario_busqueda: `${funcionario.rut} - ${funcionario.nombre} ${funcionario.primer_apellido}`,
      establecimiento_codigo: establecimiento.codigo,
      establecimiento_busqueda: `${establecimiento.codigo} - ${establecimiento.nombre}`,
      entidad_regional_id: entidadRegional.id,
      entidad_regional_busqueda: `${entidadRegional.entidad.rut} - ${entidadRegional.entidad.nombre} - ${entidadRegional.region.nombre}`,
      fecha_inicio: contrato.fecha_inicio,
      fecha_termino: contrato.fecha_termino || '',
      hora_inicio: contrato.hora_inicio,
      hora_termino: contrato.hora_termino,
      remuneracion_contractual: contrato.remuneracion_contractual,
      tipo_contrato: contrato.tipo_contrato,
      cargo: contrato.cargo,
      jornada_horas: contrato.jornada_horas,
      activo: contrato.activo
    });

    this.loading.set(false);
  }

  // Búsqueda de Funcionario por RUT
  buscarFuncionarios(termino: string): void {
    // El RUT debe enviarse con formato (puntos y guión) como está guardado en BD
    const rutLimpio = termino.replace(/[.-]/g, '');

    if (!rutLimpio || rutLimpio.length < 8) {
      this.funcionariosFiltrados.set([]);
      this.mostrarAutocompleteFuncionario.set(false);
      this.funcionarioNoEncontrado.set(false);
      this.rutBuscado.set('');
      return;
    }

    this.buscandoFuncionario.set(true);
    this.funcionarioNoEncontrado.set(false);
    this.rutBuscado.set(termino);

    // Enviar el RUT con formato (como viene del input con rutFormat directive)
    this.funcionarioService.buscarPorRut(termino).subscribe({
      next: (funcionario: Funcionario) => {
        // El endpoint devuelve un solo funcionario
        this.funcionariosFiltrados.set([funcionario]);
        this.mostrarAutocompleteFuncionario.set(true);
        this.funcionarioNoEncontrado.set(false);
        this.buscandoFuncionario.set(false);
      },
      error: (err: any) => {
        console.error('Error al buscar funcionario:', err);
        this.funcionariosFiltrados.set([]);
        this.mostrarAutocompleteFuncionario.set(false);
        // Si es error 404, el funcionario no existe
        this.funcionarioNoEncontrado.set(true);
        this.buscandoFuncionario.set(false);
      }
    });
  }

  // Navegar a crear funcionario con el RUT pre-llenado
  crearNuevoFuncionario(): void {
    const rut = this.rutBuscado();
    this.router.navigate(['/funcionarios/crear'], { queryParams: { rut } });
  }

  seleccionarFuncionario(funcionario: Funcionario): void {
    this.funcionarioSeleccionado.set(funcionario);
    this.formulario.patchValue({
      funcionario_id: funcionario.id,
      funcionario_busqueda: `${funcionario.rut} - ${funcionario.nombre} ${funcionario.primer_apellido}`
    });
    this.mostrarAutocompleteFuncionario.set(false);
  }

  // Búsqueda de Establecimientos (filtrado local)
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

  seleccionarEstablecimiento(establecimiento: Establecimiento): void {
    this.establecimientoSeleccionado.set(establecimiento);
    this.formulario.patchValue({
      establecimiento_codigo: establecimiento.codigo,
      establecimiento_busqueda: `${establecimiento.codigo} - ${establecimiento.nombre}`
    });
    this.mostrarAutocompleteEstablecimiento.set(false);
  }

  limpiarEstablecimiento(): void {
    this.establecimientoSeleccionado.set(null);
    this.formulario.patchValue({
      establecimiento_codigo: '',
      establecimiento_busqueda: ''
    });
    this.establecimientosFiltrados.set([]);
  }

  // Búsqueda de Entidades Regionales (filtrado local)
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

  seleccionarEntidadRegional(entidad: EntidadRegional): void {
    this.entidadRegionalSeleccionada.set(entidad);
    this.formulario.patchValue({
      entidad_regional_id: entidad.id,
      entidad_regional_busqueda: `${entidad.entidad.rut} - ${entidad.entidad.nombre} - ${entidad.region.nombre}`
    });
    this.mostrarAutocompleteEntidad.set(false);
  }

  limpiarEntidadRegional(): void {
    this.entidadRegionalSeleccionada.set(null);
    this.formulario.patchValue({
      entidad_regional_id: '',
      entidad_regional_busqueda: ''
    });
    this.entidadesRegionalesFiltradas.set([]);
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
      funcionario_id: formValue.funcionario_id,
      establecimiento_codigo: formValue.establecimiento_codigo,
      entidad_regional_id: formValue.entidad_regional_id,
      fecha_inicio: formValue.fecha_inicio,
      fecha_termino: formValue.fecha_termino || undefined,
      hora_inicio: formValue.hora_inicio,
      hora_termino: formValue.hora_termino,
      remuneracion_contractual: Number(formValue.remuneracion_contractual),
      tipo_contrato: formValue.tipo_contrato as TipoContrato,
      cargo: formValue.cargo,
      jornada_horas: Number(formValue.jornada_horas),
      activo: formValue.activo
    };

    this.contratoService.actualizarContrato(this.contratoId, data).subscribe({
      next: () => {
        this.router.navigate(['/contratos']);
      },
      error: (err) => {
        this.error.set('Error al actualizar el contrato. Por favor, intenta nuevamente.');
        this.saving.set(false);
        console.error('Error:', err);
      }
    });
  }
}
