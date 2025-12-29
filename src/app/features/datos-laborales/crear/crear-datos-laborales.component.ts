import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatosLaboralesService } from '../../../core/services/datos-laborales.service';
import { ContratoService } from '../../../core/services/contrato.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { ContratoAutocomplete } from '../../../core/models/contrato-autocomplete.model';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-crear-datos-laborales',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NavbarComponent],
  templateUrl: './crear-datos-laborales.component.html',
  styleUrl: './crear-datos-laborales.component.css'
})
export class CrearDatosLaboralesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly datosLaboralesService = inject(DatosLaboralesService);
  private readonly contratoService = inject(ContratoService);

  formulario!: FormGroup;
  loading = signal(false);
  error = signal('');

  // Autocomplete para contratos
  contratoSearchTerm = signal('');
  contratoSearchResults = signal<ContratoAutocomplete[]>([]);
  showContratoAutocomplete = signal(false);
  contratoSearchLoading = signal(false);
  private contratoSearchSubject = new Subject<string>();
  contratoSeleccionado = signal<ContratoAutocomplete | null>(null);

  // Todos los contratos activos (cargados una sola vez)
  todosLosContratos = signal<ContratoAutocomplete[]>([]);

  // Total de horas calculado
  totalHoras = signal(0);

  ngOnInit(): void {
    this.inicializarFormulario();
    this.cargarContratosActivos();
    this.setupContratoAutocomplete();
    this.setupHorasCalculation();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      contrato_id: ['', [Validators.required]],
      funcion_principal: ['', [Validators.required, Validators.maxLength(200)]],
      horas_directivas: [0, [Validators.required, Validators.min(0)]],
      horas_tecnico_pedagogicas: [0, [Validators.required, Validators.min(0)]],
      horas_aula: [0, [Validators.required, Validators.min(0)]],
      remuneracion_promedio_ultimos_12_meses: [0, [Validators.required, Validators.min(0)]],
      acreditacion_brp: ['', [Validators.required, Validators.maxLength(200)]]
    });
  }

  private setupHorasCalculation(): void {
    // Recalcular total de horas cuando cambie cualquier campo de horas
    this.formulario.get('horas_directivas')?.valueChanges.subscribe(() => this.calcularTotalHoras());
    this.formulario.get('horas_tecnico_pedagogicas')?.valueChanges.subscribe(() => this.calcularTotalHoras());
    this.formulario.get('horas_aula')?.valueChanges.subscribe(() => this.calcularTotalHoras());
  }

  private calcularTotalHoras(): void {
    const directivas = Number(this.formulario.get('horas_directivas')?.value || 0);
    const tecnicoPedagogicas = Number(this.formulario.get('horas_tecnico_pedagogicas')?.value || 0);
    const aula = Number(this.formulario.get('horas_aula')?.value || 0);

    const total = directivas + tecnicoPedagogicas + aula;
    this.totalHoras.set(total);
  }

  private cargarContratosActivos(): void {
    this.contratoService.getContratos().subscribe({
      next: (contratos) => {
        // Filtrar solo contratos activos y convertir a ContratoAutocomplete
        const contratosActivos = contratos
          .filter(c => c.activo)
          .map(c => ({
            id: c.id,
            funcionario: {
              id: c.funcionario.id,
              nombre_completo: `${c.funcionario.nombre} ${c.funcionario.primer_apellido} ${c.funcionario.segundo_apellido || ''}`.trim(),
              rut: c.funcionario.rut
            },
            establecimiento: {
              codigo: c.establecimiento.codigo,
              nombre: c.establecimiento.nombre
            },
            entidad_regional: {
              id: c.entidad_regional.id,
              nombre: c.entidad_regional.entidad.nombre
            },
            fecha_inicio: c.fecha_inicio,
            fecha_termino: c.fecha_termino || undefined,
            tipo_contrato: c.tipo_contrato,
            cargo: c.cargo,
            jornada_horas: c.jornada_horas,
            activo: c.activo
          }));
        this.todosLosContratos.set(contratosActivos);
      },
      error: (err) => {
        console.error('Error al cargar contratos:', err);
        this.error.set('Error al cargar los contratos disponibles');
      }
    });
  }

  private setupContratoAutocomplete(): void {
    this.contratoSearchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(term => {
      if (term.trim().length < 2) {
        this.contratoSearchResults.set([]);
        this.showContratoAutocomplete.set(false);
        return;
      }

      // Filtrar localmente
      const terminoBusqueda = term.toLowerCase().trim();
      const resultados = this.todosLosContratos().filter(contrato =>
        contrato.funcionario.nombre_completo.toLowerCase().includes(terminoBusqueda) ||
        contrato.funcionario.rut.toLowerCase().includes(terminoBusqueda) ||
        contrato.establecimiento.nombre.toLowerCase().includes(terminoBusqueda) ||
        contrato.establecimiento.codigo.toLowerCase().includes(terminoBusqueda) ||
        contrato.entidad_regional.nombre.toLowerCase().includes(terminoBusqueda) ||
        contrato.cargo.toLowerCase().includes(terminoBusqueda)
      ).slice(0, 15); // Limitar a 15 resultados

      this.contratoSearchResults.set(resultados);
      this.showContratoAutocomplete.set(resultados.length > 0);
    });
  }

  onContratoSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.contratoSearchTerm.set(value);
    this.contratoSearchSubject.next(value);
  }

  selectContrato(contrato: ContratoAutocomplete): void {
    this.contratoSeleccionado.set(contrato);
    this.formulario.patchValue({ contrato_id: contrato.id });
    this.contratoSearchTerm.set('');
    this.showContratoAutocomplete.set(false);
    this.contratoSearchResults.set([]);
  }

  clearContratoSearch(): void {
    this.contratoSearchTerm.set('');
    this.contratoSearchResults.set([]);
    this.showContratoAutocomplete.set(false);
    this.contratoSeleccionado.set(null);
    this.formulario.patchValue({ contrato_id: '' });
  }

  onContratoSearchBlur(): void {
    // Delay to allow click on autocomplete item
    setTimeout(() => {
      this.showContratoAutocomplete.set(false);
    }, 200);
  }

  onSubmit(): void {
    // Validar total de horas
    if (this.totalHoras() > 44) {
      this.error.set('El total de horas no puede superar las 44 horas semanales');
      return;
    }

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.error.set('Por favor, completa todos los campos requeridos correctamente');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    const formValue = this.formulario.value;

    const data = {
      contrato_id: formValue.contrato_id,
      funcion_principal: formValue.funcion_principal,
      horas_directivas: Number(formValue.horas_directivas),
      horas_tecnico_pedagogicas: Number(formValue.horas_tecnico_pedagogicas),
      horas_aula: Number(formValue.horas_aula),
      remuneracion_promedio_ultimos_12_meses: Number(formValue.remuneracion_promedio_ultimos_12_meses),
      acreditacion_brp: formValue.acreditacion_brp
    };

    this.datosLaboralesService.crearDatosLaborales(data).subscribe({
      next: () => {
        this.router.navigate(['/datos-laborales']);
      },
      error: (err) => {
        this.error.set('Error al crear los datos laborales. Por favor, intenta nuevamente.');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/datos-laborales']);
  }

  getColorTotalHoras(): string {
    const total = this.totalHoras();
    if (total > 44) return 'text-red-600';
    if (total === 44) return 'text-green-600';
    if (total > 40) return 'text-yellow-600';
    return 'text-gray-900';
  }
}
