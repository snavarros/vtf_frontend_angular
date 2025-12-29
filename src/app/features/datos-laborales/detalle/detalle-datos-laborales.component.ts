import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { DatosLaboralesService } from '../../../core/services/datos-laborales.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { DatosLaborales } from '../../../core/models/datos-laborales.model';

@Component({
  selector: 'app-detalle-datos-laborales',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './detalle-datos-laborales.component.html',
  styleUrl: './detalle-datos-laborales.component.css'
})
export class DetalleDatosLaboralesComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly datosLaboralesService = inject(DatosLaboralesService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  datos = signal<DatosLaborales | null>(null);
  loading = signal(true);
  error = signal('');
  datosId = signal<string>('');

  // Permisos
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  ngOnInit(): void {
    this.verificarPermisos();

    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.datosId.set(id);
        this.cargarDatos(id);
      }
    });
  }

  private verificarPermisos(): void {
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['datos_laborales:editar', 'datos_laborales:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['datos_laborales:eliminar', 'datos_laborales:gestionar'])
    );
  }

  private cargarDatos(id: string): void {
    this.loading.set(true);
    this.error.set('');

    this.datosLaboralesService.getDatosLaboralesPorId(id).subscribe({
      next: (data) => {
        this.datos.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar los datos laborales');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  formatearMoneda(valor: number): string {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP'
    }).format(valor);
  }

  getPorcentajeHoras(horas: number): number {
    const total = this.datos()?.total_horas || 1;
    return Math.round((horas / total) * 100);
  }

  getColorTotalHoras(): string {
    const total = this.datos()?.total_horas || 0;
    if (total > 44) return 'text-red-600';
    if (total === 44) return 'text-green-600';
    if (total > 40) return 'text-yellow-600';
    return 'text-gray-900';
  }

  eliminar(): void {
    if (!this.puedeEliminar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para eliminar datos laborales');
      return;
    }

    const datos = this.datos();
    if (!datos) return;

    const nombreCompleto = `${datos.contrato.funcionario.nombre} ${datos.contrato.funcionario.primer_apellido} ${datos.contrato.funcionario.segundo_apellido || ''}`.trim();
    if (confirm(`¿Estás seguro de eliminar los datos laborales de "${nombreCompleto}"?`)) {
      this.datosLaboralesService.eliminarDatosLaborales(this.datosId()).subscribe({
        next: () => {
          this.notificationService.success('Datos eliminados', 'Los datos laborales han sido eliminados correctamente');
          this.router.navigate(['/datos-laborales']);
        },
        error: (err) => {
          console.error('Error:', err);
        }
      });
    }
  }

  volver(): void {
    this.router.navigate(['/datos-laborales']);
  }
}
