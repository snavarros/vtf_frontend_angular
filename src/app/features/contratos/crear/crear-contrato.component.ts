import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ContratoService } from '../../../core/services/contrato.service';
import { FuncionarioService } from '../../../core/services/funcionario.service';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { EntidadService } from '../../../core/services/entidad.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Funcionario } from '../../../core/models/funcionario.model';
import { Establecimiento } from '../../../core/models/establecimiento.model';
import { EntidadRegional } from '../../../core/models/entidad.model';
import { TipoContrato } from '../../../core/models/contrato.model';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-crear-contrato',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
  templateUrl: './crear-contrato.component.html'
})
export class CrearContratoComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly contratoService = inject(ContratoService);
  private readonly funcionarioService = inject(FuncionarioService);
  private readonly establecimientoService = inject(EstablecimientoService);
  private readonly entidadService = inject(EntidadService);

  formulario!: FormGroup;
  loading = signal(false);
  error = signal('');

  // Autocomplete data
  funcionariosFiltrados = signal<Funcionario[]>([]);
  establecimientosFiltrados = signal<Establecimiento[]>([]);
  entidadesRegionalesFiltradas = signal<EntidadRegional[]>([]);

  // Selected items
  funcionarioSeleccionado = signal<Funcionario | null>(null);
  establecimientoSeleccionado = signal<Establecimiento | null>(null);
  entidadRegionalSeleccionada = signal<EntidadRegional | null>(null);

  // Autocomplete visibility
  mostrarAutocompleteFuncionario = signal(false);
  mostrarAutocompleteEstablecimiento = signal(false);
  mostrarAutocompleteEntidad = signal(false);

  tiposContrato: TipoContrato[] = ['Indefinido', 'Plazo Fijo', 'Honorarios', 'Reemplazo'];

  ngOnInit(): void {
    this.inicializarFormulario();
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

  // Búsqueda de Funcionarios
  buscarFuncionarios(termino: string): void {
    if (!termino || termino.trim().length < 2) {
      this.funcionariosFiltrados.set([]);
      this.mostrarAutocompleteFuncionario.set(false);
      return;
    }

    this.funcionarioService.getFuncionarios().subscribe({
      next: (data: Funcionario[]) => {
        const filtrados = data.filter(func =>
          func.rut.toLowerCase().includes(termino.toLowerCase()) ||
          func.nombre.toLowerCase().includes(termino.toLowerCase()) ||
          func.primer_apellido.toLowerCase().includes(termino.toLowerCase())
        ).slice(0, 15);
        this.funcionariosFiltrados.set(filtrados);
        this.mostrarAutocompleteFuncionario.set(filtrados.length > 0);
      },
      error: (err: any) => console.error('Error al buscar funcionarios:', err)
    });
  }

  seleccionarFuncionario(funcionario: Funcionario): void {
    this.funcionarioSeleccionado.set(funcionario);
    this.formulario.patchValue({
      funcionario_id: funcionario.id,
      funcionario_busqueda: `${funcionario.rut} - ${funcionario.nombre} ${funcionario.primer_apellido}`
    });
    this.mostrarAutocompleteFuncionario.set(false);
  }

  // Búsqueda de Establecimientos
  buscarEstablecimientos(termino: string): void {
    if (!termino || termino.trim().length < 2) {
      this.establecimientosFiltrados.set([]);
      this.mostrarAutocompleteEstablecimiento.set(false);
      return;
    }

    this.establecimientoService.getEstablecimientos().subscribe({
      next: (data: Establecimiento[]) => {
        const filtrados = data.filter(est =>
          est.codigo.toLowerCase().includes(termino.toLowerCase()) ||
          est.nombre.toLowerCase().includes(termino.toLowerCase())
        ).slice(0, 15);
        this.establecimientosFiltrados.set(filtrados);
        this.mostrarAutocompleteEstablecimiento.set(filtrados.length > 0);
      },
      error: (err: any) => console.error('Error al buscar establecimientos:', err)
    });
  }

  seleccionarEstablecimiento(establecimiento: Establecimiento): void {
    this.establecimientoSeleccionado.set(establecimiento);
    this.formulario.patchValue({
      establecimiento_codigo: establecimiento.codigo,
      establecimiento_busqueda: `${establecimiento.codigo} - ${establecimiento.nombre}`
    });
    this.mostrarAutocompleteEstablecimiento.set(false);
  }

  // Búsqueda de Entidades Regionales
  buscarEntidadesRegionales(termino: string): void {
    if (!termino || termino.trim().length < 2) {
      this.entidadesRegionalesFiltradas.set([]);
      this.mostrarAutocompleteEntidad.set(false);
      return;
    }

    this.entidadService.getEntidadesRegionales().subscribe({
      next: (data: EntidadRegional[]) => {
        const filtrados = data.filter(ent =>
          ent.entidad.rut.toLowerCase().includes(termino.toLowerCase()) ||
          ent.entidad.nombre.toLowerCase().includes(termino.toLowerCase()) ||
          ent.region.nombre.toLowerCase().includes(termino.toLowerCase())
        ).slice(0, 15);
        this.entidadesRegionalesFiltradas.set(filtrados);
        this.mostrarAutocompleteEntidad.set(filtrados.length > 0);
      },
      error: (err: any) => console.error('Error al buscar entidades regionales:', err)
    });
  }

  seleccionarEntidadRegional(entidad: EntidadRegional): void {
    this.entidadRegionalSeleccionada.set(entidad);
    this.formulario.patchValue({
      entidad_regional_id: entidad.id,
      entidad_regional_busqueda: `${entidad.entidad.rut} - ${entidad.entidad.nombre} - ${entidad.region.nombre}`
    });
    this.mostrarAutocompleteEntidad.set(false);
  }

  onSubmit(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.error.set('Por favor, completa todos los campos requeridos correctamente');
      return;
    }

    this.loading.set(true);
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

    this.contratoService.crearContrato(data).subscribe({
      next: () => {
        this.router.navigate(['/contratos']);
      },
      error: (err) => {
        this.error.set('Error al crear el contrato. Por favor, intenta nuevamente.');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/contratos']);
  }
}
