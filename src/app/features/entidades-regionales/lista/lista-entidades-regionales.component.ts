import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EntidadService } from '../../../core/services/entidad.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { EntidadRegional } from '../../../core/models/entidad.model';

@Component({
  selector: 'app-lista-entidades-regionales',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-entidades-regionales.component.html',
  styleUrl: './lista-entidades-regionales.component.css'
})
export class ListaEntidadesRegionalesComponent implements OnInit {
  private readonly entidadService = inject(EntidadService);
  private readonly authService = inject(AuthService);

  entidadesRegionales = signal<EntidadRegional[]>([]);
  loading = signal(true);
  error = signal('');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  ngOnInit(): void {
    this.verificarPermisos();
    this.cargarEntidadesRegionales();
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

  private cargarEntidadesRegionales(): void {
    this.loading.set(true);
    this.error.set('');

    this.entidadService.getEntidadesRegionales().subscribe({
      next: (data) => {
        this.entidadesRegionales.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar las entidades regionales');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  eliminarEntidadRegional(id: number, entidadNombre: string, regionNombre: string): void {
    if (!this.puedeEliminar()) {
      alert('No tienes permisos para eliminar entidades regionales');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar la relación "${entidadNombre}" - "${regionNombre}"?`)) {
      this.entidadService.eliminarEntidadRegional(id).subscribe({
        next: () => {
          this.cargarEntidadesRegionales();
        },
        error: (err) => {
          alert('Error al eliminar la entidad regional');
          console.error('Error:', err);
        }
      });
    }
  }
}
