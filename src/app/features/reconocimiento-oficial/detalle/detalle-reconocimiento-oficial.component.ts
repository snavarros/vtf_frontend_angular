import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ReconocimientoOficialService } from '../../../core/services/reconocimiento-oficial.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { ReconocimientoOficial, EstadoReconocimiento } from '../../../core/models/reconocimiento-oficial.model';
import { CustomValidators } from '../../../core/validators/custom-validators';

@Component({
  selector: 'app-detalle-reconocimiento-oficial',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NavbarComponent],
  templateUrl: './detalle-reconocimiento-oficial.component.html',
  styleUrl: './detalle-reconocimiento-oficial.component.css'
})
export class DetalleReconocimientoOficialComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly reconocimientoService = inject(ReconocimientoOficialService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  reconocimiento = signal<ReconocimientoOficial | null>(null);
  loading = signal(true);
  error = signal('');
  reconocimientoId = signal<string>('');

  // Formularios para acciones
  formularioAprobar!: FormGroup;
  formularioRevocar!: FormGroup;

  // Estados de loading para cada acción
  loadingAprobar = signal(false);
  loadingRechazar = signal(false);
  loadingRevocar = signal(false);

  // Modales
  mostrarModalAprobar = signal(false);
  mostrarModalRechazar = signal(false);
  mostrarModalRevocar = signal(false);

  // Permisos
  puedeGestionar = signal(false);
  puedeEliminar = signal(false);

  // Sistema de tabs
  tabActual = signal<string>('informacion');

  ngOnInit(): void {
    this.verificarPermisos();
    this.inicializarFormularios();

    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.reconocimientoId.set(id);
        this.cargarReconocimiento(id);
      }
    });
  }

  private verificarPermisos(): void {
    this.puedeGestionar.set(
      this.authService.hasAnyPermission(['reconocimiento_oficial:editar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['reconocimiento_oficial:eliminar', 'reconocimiento_oficial:editar'])
    );
  }

  private inicializarFormularios(): void {
    const today = new Date().toISOString().split('T')[0];

    this.formularioAprobar = this.fb.group({
      fecha_emision: [today, [Validators.required]]
    });

    this.formularioRevocar = this.fb.group({
      fecha_revocacion: [today, [Validators.required]],
      razon: ['', [Validators.required]]
    });
  }

  private cargarReconocimiento(id: string): void {
    this.loading.set(true);
    this.error.set('');

    this.reconocimientoService.getReconocimientoPorId(id).subscribe({
      next: (data) => {
        this.reconocimiento.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar el reconocimiento oficial');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  getEstadoBadgeClass(estado: EstadoReconocimiento): string {
    switch (estado) {
      case 'Solicitado':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'Aprobado':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'Rechazado':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'Revocado':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  }

  // Acciones de estados
  abrirModalAprobar(): void {
    if (!this.puedeGestionar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para aprobar reconocimientos');
      return;
    }

    // Actualizar validadores con la fecha de solicitud
    const reconocimiento = this.reconocimiento();
    if (reconocimiento) {
      const fechaSolicitud = new Date(reconocimiento.fecha_solicitud);
      this.formularioAprobar.get('fecha_emision')?.setValidators([
        Validators.required,
        CustomValidators.fechaNoPosteriorA(fechaSolicitud)
      ]);
      this.formularioAprobar.get('fecha_emision')?.updateValueAndValidity();
    }

    this.mostrarModalAprobar.set(true);
  }

  abrirModalRechazar(): void {
    if (!this.puedeGestionar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para rechazar reconocimientos');
      return;
    }
    this.mostrarModalRechazar.set(true);
  }

  abrirModalRevocar(): void {
    if (!this.puedeGestionar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para revocar reconocimientos');
      return;
    }

    // Actualizar validadores con la fecha de emisión
    const reconocimiento = this.reconocimiento();
    if (reconocimiento && reconocimiento.fecha_emision) {
      const fechaEmision = new Date(reconocimiento.fecha_emision);
      this.formularioRevocar.get('fecha_revocacion')?.setValidators([
        Validators.required,
        CustomValidators.fechaNoPosteriorA(fechaEmision)
      ]);
      this.formularioRevocar.get('fecha_revocacion')?.updateValueAndValidity();
    }

    this.mostrarModalRevocar.set(true);
  }

  aprobar(): void {
    if (this.formularioAprobar.invalid) {
      this.formularioAprobar.markAllAsTouched();
      return;
    }

    this.loadingAprobar.set(true);

    const data = {
      fecha_emision: this.formularioAprobar.value.fecha_emision
    };

    this.reconocimientoService.aprobarReconocimiento(this.reconocimientoId(), data).subscribe({
      next: () => {
        this.notificationService.success('Reconocimiento Aprobado', 'El reconocimiento ha sido aprobado correctamente');
        this.mostrarModalAprobar.set(false);
        this.cargarReconocimiento(this.reconocimientoId());
        this.loadingAprobar.set(false);
      },
      error: (err) => {
        this.loadingAprobar.set(false);
        console.error('Error:', err);
      }
    });
  }

  rechazar(): void {
    this.loadingRechazar.set(true);

    this.reconocimientoService.rechazarReconocimiento(this.reconocimientoId()).subscribe({
      next: () => {
        this.notificationService.success('Reconocimiento Rechazado', 'El reconocimiento ha sido rechazado');
        this.mostrarModalRechazar.set(false);
        this.cargarReconocimiento(this.reconocimientoId());
        this.loadingRechazar.set(false);
      },
      error: (err) => {
        this.loadingRechazar.set(false);
        console.error('Error:', err);
      }
    });
  }

  revocar(): void {
    if (this.formularioRevocar.invalid) {
      this.formularioRevocar.markAllAsTouched();
      return;
    }

    this.loadingRevocar.set(true);

    const data = {
      fecha_revocacion: this.formularioRevocar.value.fecha_revocacion,
      razon: this.formularioRevocar.value.razon
    };

    this.reconocimientoService.revocarReconocimiento(this.reconocimientoId(), data).subscribe({
      next: () => {
        this.notificationService.success('Reconocimiento Revocado', 'El reconocimiento ha sido revocado');
        this.mostrarModalRevocar.set(false);
        this.cargarReconocimiento(this.reconocimientoId());
        this.loadingRevocar.set(false);
      },
      error: (err) => {
        this.loadingRevocar.set(false);
        console.error('Error:', err);
      }
    });
  }

  eliminar(): void {
    if (!this.puedeEliminar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para eliminar reconocimientos');
      return;
    }

    const reconocimiento = this.reconocimiento();
    if (!reconocimiento) return;

    if (confirm(`¿Estás seguro de eliminar el reconocimiento oficial de "${reconocimiento.establecimiento.nombre}"?`)) {
      this.reconocimientoService.eliminarReconocimiento(this.reconocimientoId()).subscribe({
        next: () => {
          this.notificationService.success('Reconocimiento eliminado', 'El reconocimiento ha sido eliminado correctamente');
          this.router.navigate(['/reconocimiento-oficial']);
        },
        error: (err) => {
          console.error('Error:', err);
        }
      });
    }
  }

  volver(): void {
    this.router.navigate(['/reconocimiento-oficial']);
  }

  cambiarTab(tab: string): void {
    // Si es una tab de navegación a documentos, redirigir
    if (tab === 'documentos') {
      this.router.navigate(['/reconocimiento-oficial', this.reconocimientoId(), 'documentos']);
      return;
    }
    // Para tabs normales, simplemente cambiar la tab activa
    this.tabActual.set(tab);
  }
}
