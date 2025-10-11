import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Establecimiento } from '../../../core/models/establecimiento.model';

@Component({
  selector: 'app-lista-establecimientos',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-establecimientos.component.html',
  styleUrl: './lista-establecimientos.component.css'
})
export class ListaEstablecimientosComponent implements OnInit {
  private readonly establecimientoService = inject(EstablecimientoService);
  private readonly authService = inject(AuthService);

  establecimientos = signal<Establecimiento[]>([]);
  loading = signal(true);
  error = signal('');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  ngOnInit(): void {
    this.verificarPermisos();
    this.cargarEstablecimientos();
  }

  private verificarPermisos(): void {
    this.puedeCrear.set(
      this.authService.hasAnyPermission(['establecimiento:crear', 'establecimiento:gestionar'])
    );
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['establecimiento:actualizar', 'establecimiento:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['establecimiento:eliminar', 'establecimiento:gestionar'])
    );
  }

  private cargarEstablecimientos(): void {
    this.loading.set(true);
    this.error.set('');

    this.establecimientoService.getEstablecimientos().subscribe({
      next: (data) => {
        this.establecimientos.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar los establecimientos');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  eliminarEstablecimiento(codigo: string, nombre: string): void {
    if (!this.puedeEliminar()) {
      alert('No tienes permisos para eliminar establecimientos');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar el establecimiento "${nombre}"?`)) {
      this.establecimientoService.eliminarEstablecimiento(codigo).subscribe({
        next: () => {
          this.cargarEstablecimientos();
        },
        error: (err) => {
          alert('Error al eliminar el establecimiento');
          console.error('Error:', err);
        }
      });
    }
  }
}
