import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ReconocimientoOficialService } from '../../../core/services/reconocimiento-oficial.service';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { EstablecimientoAutocomplete } from '../../../core/models/establecimiento-autocomplete.model';
import { EstadoReconocimiento } from '../../../core/models/reconocimiento-oficial.model';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';

@Component({
  selector: 'app-crear-reconocimiento-oficial',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NavbarComponent],
  templateUrl: './crear-reconocimiento-oficial.component.html',
  styleUrl: './crear-reconocimiento-oficial.component.css'
})
export class CrearReconocimientoOficialComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly reconocimientoService = inject(ReconocimientoOficialService);
  private readonly establecimientoService = inject(EstablecimientoService);

  formulario!: FormGroup;
  loading = signal(false);
  error = signal('');

  // Opciones de estado disponibles
  estadosDisponibles: EstadoReconocimiento[] = ['Solicitado', 'Aprobado', 'Revocado', 'Rechazado'];

  // Autocomplete para establecimientos
  establecimientoSearchTerm = signal('');
  establecimientoSearchResults = signal<EstablecimientoAutocomplete[]>([]);
  showEstablecimientoAutocomplete = signal(false);
  establecimientoSearchLoading = signal(false);
  private establecimientoSearchSubject = new Subject<string>();
  establecimientoSeleccionado = signal<EstablecimientoAutocomplete | null>(null);

  // Establecimiento preseleccionado
  establecimientoCodigoPreseleccionado = signal<string | null>(null);

  ngOnInit(): void {
    this.inicializarFormulario();
    this.setupEstablecimientoAutocomplete();

    // Verificar si hay un establecimiento preseleccionado
    this.route.paramMap.subscribe(params => {
      const codigo = params.get('establecimiento_codigo');
      if (codigo) {
        this.establecimientoCodigoPreseleccionado.set(codigo);
        this.formulario.patchValue({ establecimiento_codigo: codigo });
        // Cargar la información completa del establecimiento preseleccionado
        this.cargarEstablecimientoPreseleccionado(codigo);
      }
    });
  }

  private cargarEstablecimientoPreseleccionado(codigo: string): void {
    this.establecimientoService.getEstablecimiento(codigo).subscribe({
      next: (establecimiento) => {
        const autocompleteData: EstablecimientoAutocomplete = {
          codigo: establecimiento.codigo,
          nombre: establecimiento.nombre,
          rbd: establecimiento.rbd,
          comuna: establecimiento.comuna.nombre,
          region: establecimiento.comuna.provincia.region.nombre
        };
        this.establecimientoSeleccionado.set(autocompleteData);
      },
      error: (err) => {
        console.error('Error al cargar establecimiento preseleccionado:', err);
      }
    });
  }

  private inicializarFormulario(): void {
    const today = new Date().toISOString().split('T')[0];

    this.formulario = this.fb.group({
      establecimiento_codigo: ['', [Validators.required]],
      fecha_solicitud: [today, [Validators.required]],
      estado: ['Solicitado', [Validators.required]],
      observaciones: ['', [Validators.maxLength(500)]]
    });
  }

  private setupEstablecimientoAutocomplete(): void {
    this.establecimientoSearchSubject.pipe(
      debounceTime(700),
      distinctUntilChanged(),
      switchMap(term => {
        if (term.trim().length < 2) {
          this.establecimientoSearchResults.set([]);
          this.showEstablecimientoAutocomplete.set(false);
          return [];
        }
        this.establecimientoSearchLoading.set(true);
        return this.establecimientoService.buscarEstablecimientos(term, 10);
      })
    ).subscribe({
      next: (results) => {
        this.establecimientoSearchResults.set(results);
        this.showEstablecimientoAutocomplete.set(true);
        this.establecimientoSearchLoading.set(false);
      },
      error: (err) => {
        console.error('Error en búsqueda de establecimientos:', err);
        this.establecimientoSearchLoading.set(false);
        this.establecimientoSearchResults.set([]);
        this.showEstablecimientoAutocomplete.set(false);
      }
    });
  }

  onEstablecimientoSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.establecimientoSearchTerm.set(value);
    this.establecimientoSearchSubject.next(value);
  }

  selectEstablecimiento(establecimiento: EstablecimientoAutocomplete): void {
    this.establecimientoSeleccionado.set(establecimiento);
    this.formulario.patchValue({ establecimiento_codigo: establecimiento.codigo });
    this.establecimientoSearchTerm.set('');
    this.showEstablecimientoAutocomplete.set(false);
    this.establecimientoSearchResults.set([]);
  }

  clearEstablecimientoSearch(): void {
    this.establecimientoSearchTerm.set('');
    this.establecimientoSearchResults.set([]);
    this.showEstablecimientoAutocomplete.set(false);
    this.establecimientoSeleccionado.set(null);
    this.formulario.patchValue({ establecimiento_codigo: '' });
  }

  onEstablecimientoSearchBlur(): void {
    // Delay to allow click on autocomplete item
    setTimeout(() => {
      this.showEstablecimientoAutocomplete.set(false);
    }, 200);
  }

  onSubmit(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.error.set('Por favor, completa todos los campos requeridos correctamente');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    const formValue = this.formulario.value;

    const data = {
      establecimiento_codigo: formValue.establecimiento_codigo,
      fecha_solicitud: formValue.fecha_solicitud,
      estado: formValue.estado,
      observaciones: formValue.observaciones || undefined
    };

    this.reconocimientoService.crearReconocimiento(data).subscribe({
      next: () => {
        if (this.establecimientoCodigoPreseleccionado()) {
          this.router.navigate(['/establecimientos', this.establecimientoCodigoPreseleccionado()]);
        } else {
          this.router.navigate(['/reconocimiento-oficial']);
        }
      },
      error: (err) => {
        this.error.set('Error al crear la solicitud de reconocimiento. Por favor, intenta nuevamente.');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  cancelar(): void {
    if (this.establecimientoCodigoPreseleccionado()) {
      this.router.navigate(['/establecimientos', this.establecimientoCodigoPreseleccionado()]);
    } else {
      this.router.navigate(['/reconocimiento-oficial']);
    }
  }
}
