import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ReconocimientoOficialService } from '../../../core/services/reconocimiento-oficial.service';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Establecimiento } from '../../../core/models/establecimiento.model';

@Component({
  selector: 'app-crear-reconocimiento-oficial',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent],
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

  // Establecimientos disponibles
  establecimientos = signal<Establecimiento[]>([]);
  loadingEstablecimientos = signal(false);

  // Establecimiento preseleccionado
  establecimientoCodigoPreseleccionado = signal<string | null>(null);

  ngOnInit(): void {
    this.inicializarFormulario();
    this.cargarEstablecimientos();

    // Verificar si hay un establecimiento preseleccionado
    this.route.paramMap.subscribe(params => {
      const codigo = params.get('establecimiento_codigo');
      if (codigo) {
        this.establecimientoCodigoPreseleccionado.set(codigo);
        this.formulario.patchValue({ establecimiento_codigo: codigo });
      }
    });
  }

  private inicializarFormulario(): void {
    const today = new Date().toISOString().split('T')[0];

    this.formulario = this.fb.group({
      establecimiento_codigo: ['', [Validators.required]],
      fecha_solicitud: [today, [Validators.required]],
      observaciones: ['', [Validators.maxLength(500)]]
    });
  }

  private cargarEstablecimientos(): void {
    this.loadingEstablecimientos.set(true);

    this.establecimientoService.getEstablecimientos().subscribe({
      next: (data) => {
        // Filtrar solo establecimientos activos
        this.establecimientos.set(data.filter(e => e.estado === 'Activo'));
        this.loadingEstablecimientos.set(false);
      },
      error: (err) => {
        console.error('Error al cargar establecimientos:', err);
        this.loadingEstablecimientos.set(false);
      }
    });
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
