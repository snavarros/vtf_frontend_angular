import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { GrupoService } from '../../../core/services/grupo.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Grupo } from '../../../core/models/grupo.model';

@Component({
  selector: 'app-detalle-grupo',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './detalle-grupo.component.html'
})
export class DetalleGrupoComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly grupoService = inject(GrupoService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  grupo = signal<Grupo | null>(null);
  loading = signal(true);
  error = signal('');
  grupoId = 0;

  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  ngOnInit(): void {
    this.grupoId = Number(this.route.snapshot.paramMap.get('id') || '0');
    this.verificarPermisos();
    this.cargarGrupo();
  }

  private verificarPermisos(): void {
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['grupo:editar', 'grupo:gestionar', 'establecimiento:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['grupo:eliminar', 'grupo:gestionar', 'establecimiento:gestionar'])
    );
  }

  private cargarGrupo(): void {
    this.loading.set(true);
    this.error.set('');

    this.grupoService.getGrupo(this.grupoId).subscribe({
      next: (data) => {
        this.grupo.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar el grupo');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  volver(): void {
    this.location.back();
  }

  eliminarGrupo(): void {
    if (!this.puedeEliminar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para eliminar grupos');
      return;
    }

    const grupo = this.grupo();
    if (!grupo) return;

    if (confirm(`¿Estás seguro de eliminar el grupo ${grupo.correl_grupo}?`)) {
      this.grupoService.eliminarGrupo(this.grupoId).subscribe({
        next: () => {
          this.notificationService.success('Grupo eliminado', 'El grupo ha sido eliminado exitosamente');
          this.volver();
        },
        error: (err) => {
          // El interceptor ya muestra el error del backend
          console.error('Error al eliminar grupo:', err);
        }
      });
    }
  }
}
