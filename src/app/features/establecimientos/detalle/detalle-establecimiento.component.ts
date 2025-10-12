import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Establecimiento } from '../../../core/models/establecimiento.model';

@Component({
  selector: 'app-detalle-establecimiento',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './detalle-establecimiento.component.html',
  styleUrl: './detalle-establecimiento.component.css'
})
export class DetalleEstablecimientoComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly establecimientoService = inject(EstablecimientoService);
  private readonly authService = inject(AuthService);

  establecimiento = signal<Establecimiento | null>(null);
  loading = signal(true);
  error = signal('');
  codigo = '';

  puedeEditar = signal(false);

  ngOnInit(): void {
    this.codigo = this.route.snapshot.paramMap.get('codigo') || '';
    this.verificarPermisos();
    this.cargarEstablecimiento();
  }

  private verificarPermisos(): void {
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['establecimiento:editar', 'establecimiento:gestionar'])
    );
  }

  private cargarEstablecimiento(): void {
    this.loading.set(true);
    this.error.set('');

    this.establecimientoService.getEstablecimiento(this.codigo).subscribe({
      next: (data) => {
        this.establecimiento.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar el establecimiento');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  volver(): void {
    this.router.navigate(['/establecimientos']);
  }

  /**
   * Formatea una fecha ISO 8601 a formato chileno (dd-mm-yyyy)
   */
  formatearFecha(fecha: string): string {
    if (!fecha) return 'N/A';

    // Extraer solo la fecha (YYYY-MM-DD) del string
    const soloFecha = fecha.split('T')[0].split(' ')[0];
    const [year, month, day] = soloFecha.split('-');

    // Retornar en formato chileno dd-mm-yyyy
    return `${day}-${month}-${year}`;
  }
}
