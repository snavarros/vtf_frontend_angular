import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormArray, FormControl } from '@angular/forms';
import { EstadoTransitorioEstablecimientoService } from '../../../core/services/estado-transitorio-establecimiento.service';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { GrupoService } from '../../../core/services/grupo.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { EstablecimientoAutocomplete } from '../../../core/models/establecimiento-autocomplete.model';
import { Grupo } from '../../../core/models/grupo.model';
import { TIPOS_ESTADO, TipoEstado } from '../../../core/models/estado-transitorio-establecimiento.model';
import { debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';

@Component({
  selector: 'app-crear-estado-transitorio',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NavbarComponent],
  templateUrl: './crear-estado-transitorio.component.html',
  styleUrl: './crear-estado-transitorio.component.css'
})
export class CrearEstadoTransitorioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly service = inject(EstadoTransitorioEstablecimientoService);
  private readonly establecimientoService = inject(EstablecimientoService);
  private readonly grupoService = inject(GrupoService);

  formulario!: FormGroup;
  loading = signal(false);
  error = signal('');

  // Tipos de estado disponibles
  tiposEstado = TIPOS_ESTADO;

  // Autocomplete de establecimientos
  establecimientosBusqueda = signal<EstablecimientoAutocomplete[]>([]);
  establecimientoSeleccionado = signal<EstablecimientoAutocomplete | null>(null);
  mostrarSugerencias = signal(false);

  // Grupos del establecimiento
  grupos = signal<Grupo[]>([]);
  cargandoGrupos = signal(false);

  // Tags/Etiquetas
  etiquetas = signal<string[]>([]);
  nuevaEtiqueta = signal('');

  ngOnInit(): void {
    this.inicializarFormulario();
    this.configurarBusquedaEstablecimiento();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
      establecimiento_busqueda: ['', [Validators.required]],
      establecimiento_codigo: ['', [Validators.required]],
      tipo_estado: ['', [Validators.required]],
      fecha_inicio: ['', [Validators.required]],
      fecha_fin: [''],
      alcance_tipo: ['Total', [Validators.required]],
      grupos_afectados: [[]],
      motivo: ['', [Validators.required, Validators.minLength(10)]]
    });

    // Escuchar cambios en alcance_tipo
    this.formulario.get('alcance_tipo')?.valueChanges.subscribe(alcance => {
      if (alcance === 'Grupos') {
        this.formulario.get('grupos_afectados')?.setValidators([Validators.required]);
      } else {
        this.formulario.get('grupos_afectados')?.clearValidators();
        this.formulario.get('grupos_afectados')?.setValue([]);
      }
      this.formulario.get('grupos_afectados')?.updateValueAndValidity();
    });
  }

  private configurarBusquedaEstablecimiento(): void {
    this.formulario.get('establecimiento_busqueda')?.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap(termino => {
          if (typeof termino === 'string' && termino.trim().length >= 2) {
            return this.establecimientoService.buscarEstablecimientos(termino, 10);
          }
          return of([]);
        })
      )
      .subscribe(resultados => {
        this.establecimientosBusqueda.set(resultados);
        this.mostrarSugerencias.set(resultados.length > 0);
      });
  }

  seleccionarEstablecimiento(establecimiento: EstablecimientoAutocomplete): void {
    this.establecimientoSeleccionado.set(establecimiento);
    this.formulario.patchValue({
      establecimiento_busqueda: `${establecimiento.codigo} - ${establecimiento.nombre}`,
      establecimiento_codigo: establecimiento.codigo
    });
    this.mostrarSugerencias.set(false);

    // Cargar grupos del establecimiento
    this.cargarGrupos(establecimiento.codigo);
  }

  private cargarGrupos(codigoEstablecimiento: string): void {
    this.cargandoGrupos.set(true);
    this.grupoService.getGruposPorEstablecimiento(codigoEstablecimiento).subscribe({
      next: (grupos) => {
        this.grupos.set(grupos);
        this.cargandoGrupos.set(false);
      },
      error: (err) => {
        console.error('Error al cargar grupos:', err);
        this.grupos.set([]);
        this.cargandoGrupos.set(false);
      }
    });
  }

  agregarEtiqueta(): void {
    const etiqueta = this.nuevaEtiqueta().trim();
    if (etiqueta && !this.etiquetas().includes(etiqueta)) {
      this.etiquetas.update(tags => [...tags, etiqueta]);
      this.nuevaEtiqueta.set('');
    }
  }

  eliminarEtiqueta(etiqueta: string): void {
    this.etiquetas.update(tags => tags.filter(t => t !== etiqueta));
  }

  onEtiquetaKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.agregarEtiqueta();
    }
  }

  toggleGrupo(grupoId: number): void {
    const grupos = this.formulario.get('grupos_afectados')?.value || [];
    const index = grupos.indexOf(grupoId);

    if (index > -1) {
      grupos.splice(index, 1);
    } else {
      grupos.push(grupoId);
    }

    this.formulario.patchValue({ grupos_afectados: grupos });
  }

  isGrupoSeleccionado(grupoId: number): boolean {
    const grupos = this.formulario.get('grupos_afectados')?.value || [];
    return grupos.includes(grupoId);
  }

  onSubmit(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.error.set('Por favor, completa todos los campos requeridos correctamente');
      return;
    }

    if (!this.establecimientoSeleccionado()) {
      this.error.set('Debes seleccionar un establecimiento válido');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    const formValue = this.formulario.value;

    // Formatear fechas a formato ISO 8601
    const formatearFecha = (fecha: string) => {
      if (!fecha) return null;
      // Si ya tiene hora, usarla; si no, agregar 00:00:00
      if (fecha.includes('T')) {
        return fecha.length === 16 ? `${fecha}:00` : fecha;
      }
      return `${fecha}T00:00:00`;
    };

    const data = {
      establecimiento_codigo: formValue.establecimiento_codigo,
      tipo_estado: formValue.tipo_estado as TipoEstado,
      etiquetas: this.etiquetas(),
      fecha_inicio: formatearFecha(formValue.fecha_inicio)!,
      fecha_fin: formatearFecha(formValue.fecha_fin),
      alcance_tipo: formValue.alcance_tipo,
      grupos_afectados: formValue.alcance_tipo === 'Grupos' ? formValue.grupos_afectados : null,
      motivo: formValue.motivo
    };

    this.service.crearEstadoTransitorio(data).subscribe({
      next: () => {
        this.router.navigate(['/estado-transitorio-establecimiento']);
      },
      error: (err) => {
        this.error.set('Error al crear el estado transitorio. Por favor, intenta nuevamente.');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/estado-transitorio-establecimiento']);
  }

  getDescripcionTipoEstado(): string {
    const tipoSeleccionado = this.formulario.get('tipo_estado')?.value;
    if (!tipoSeleccionado) return '';
    const tipo = this.tiposEstado.find(t => t.value === tipoSeleccionado);
    return tipo ? tipo.descripcion : '';
  }
}
