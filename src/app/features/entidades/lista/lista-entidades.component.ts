import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EntidadService } from '../../../core/services/entidad.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Entidad } from '../../../core/models/entidad.model';

@Component({
  selector: 'app-lista-entidades',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-entidades.component.html'
})
export class ListaEntidadesComponent implements OnInit {
  private readonly entidadService = inject(EntidadService);
  private readonly authService = inject(AuthService);

  entidades = signal<Entidad[]>([]);
  loading = signal(true);
  error = signal('');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  ngOnInit(): void {
    this.verificarPermisos();
    this.cargarEntidades();
  }

  private verificarPermisos(): void {
    this.puedeCrear.set(
      this.authService.hasAnyPermission(['entidad:crear', 'entidad:gestionar'])
    );
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['entidad:editar', 'entidad:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['entidad:eliminar', 'entidad:gestionar'])
    );
  }

  private cargarEntidades(): void {
    this.loading.set(true);
    this.error.set('');

    this.entidadService.getEntidades().subscribe({
      next: (data) => {
        this.entidades.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar las entidades');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  eliminarEntidad(id: number, nombre: string): void {
    if (!this.puedeEliminar()) {
      alert('No tienes permisos para eliminar entidades');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar la entidad "${nombre}"?`)) {
      this.entidadService.eliminarEntidad(id).subscribe({
        next: () => {
          this.cargarEntidades();
        },
        error: (err) => {
          alert('Error al eliminar la entidad');
          console.error('Error:', err);
        }
      });
    }
  }

  getTipoLabel(tipo: string): string {
    const labels: Record<string, string> = {
      'ONG': 'ONG',
      'Municipalidad': 'Municipalidad',
      'CorporacionMunicipal': 'Corporación Municipal',
      'UniversidadPrivada': 'Universidad Privada',
      'SLEP': 'SLEP',
      'UniversidadEstatal': 'Universidad Estatal'
    };
    return labels[tipo] || tipo;
  }
}
