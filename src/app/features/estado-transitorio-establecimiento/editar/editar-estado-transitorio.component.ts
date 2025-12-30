import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { EstadoTransitorioEstablecimientoService } from '../../../core/services/estado-transitorio-establecimiento.service';
import { GrupoService } from '../../../core/services/grupo.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Grupo } from '../../../core/models/grupo.model';
import { TIPOS_ESTADO, TipoEstado, EstadoTransitorioEstablecimiento } from '../../../core/models/estado-transitorio-establecimiento.model';

@Component({
  selector: 'app-editar-estado-transitorio',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NavbarComponent],
  templateUrl: './editar-estado-transitorio.component.html',
  styleUrl: './editar-estado-transitorio.component.css'
})
export class EditarEstadoTransitorioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(EstadoTransitorioEstablecimientoService);
  private readonly grupoService = inject(GrupoService);

  formulario!: FormGroup;
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  id = '';

  // Estado original
  estadoOriginal = signal<EstadoTransitorioEstablecimiento | null>(null);

  // Tipos de estado disponibles
  tiposEstado = TIPOS_ESTADO;

  // Grupos del establecimiento
  grupos = signal<Grupo[]>([]);
  cargandoGrupos = signal(false);

  // Tags/Etiquetas
  etiquetas = signal<string[]>([]);
  nuevaEtiqueta = signal('');

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    this.inicializarFormulario();
    this.cargarEstado();
  }

  private inicializarFormulario(): void {
    this.formulario = this.fb.group({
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

  private cargarEstado(): void {
    this.loading.set(true);
    this.error.set('');

    this.service.obtenerEstadoTransitorio(this.id).subscribe({
      next: (data) => {
        this.estadoOriginal.set(data);
        this.etiquetas.set([...data.etiquetas]);
        this.cargarGrupos(data.establecimiento.codigo);
        this.cargarFormulario(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar el estado transitorio');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  private cargarFormulario(estado: EstadoTransitorioEstablecimiento): void {
    // Convertir fechas del formato backend al formato datetime-local
    const formatearFechaParaInput = (fecha: string | null): string => {
      if (!fecha) return '';
      // Si la fecha viene como "YYYY-MM-DDTHH:MM:SS", tomar solo los primeros 16 caracteres
      return fecha.substring(0, 16);
    };

    this.formulario.patchValue({
      tipo_estado: estado.tipo_estado,
      fecha_inicio: formatearFechaParaInput(estado.fecha_inicio),
      fecha_fin: formatearFechaParaInput(estado.fecha_fin),
      alcance_tipo: estado.alcance_tipo,
      grupos_afectados: estado.grupos_afectados || [],
      motivo: estado.motivo
    });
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

    this.saving.set(true);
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
      tipo_estado: formValue.tipo_estado as TipoEstado,
      etiquetas: this.etiquetas(),
      fecha_inicio: formatearFecha(formValue.fecha_inicio)!,
      fecha_fin: formatearFecha(formValue.fecha_fin),
      alcance_tipo: formValue.alcance_tipo,
      grupos_afectados: formValue.alcance_tipo === 'Grupos' ? formValue.grupos_afectados : null,
      motivo: formValue.motivo
    };

    this.service.actualizarEstadoTransitorio(this.id, data).subscribe({
      next: () => {
        this.router.navigate(['/estado-transitorio-establecimiento']);
      },
      error: (err) => {
        this.error.set('Error al actualizar el estado transitorio. Por favor, intenta nuevamente.');
        this.saving.set(false);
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
