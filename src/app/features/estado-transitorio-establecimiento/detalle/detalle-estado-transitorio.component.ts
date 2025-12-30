import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { EstadoTransitorioEstablecimientoService } from '../../../core/services/estado-transitorio-establecimiento.service';
import { GrupoService } from '../../../core/services/grupo.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { EstadoTransitorioEstablecimiento, getTipoEstadoLabel } from '../../../core/models/estado-transitorio-establecimiento.model';
import { Grupo } from '../../../core/models/grupo.model';

@Component({
  selector: 'app-detalle-estado-transitorio',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './detalle-estado-transitorio.component.html',
  styleUrl: './detalle-estado-transitorio.component.css'
})
export class DetalleEstadoTransitorioComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly service = inject(EstadoTransitorioEstablecimientoService);
  private readonly grupoService = inject(GrupoService);
  private readonly authService = inject(AuthService);

  estado = signal<EstadoTransitorioEstablecimiento | null>(null);
  grupos = signal<Grupo[]>([]);
  loading = signal(true);
  loadingGrupos = signal(false);
  error = signal('');
  id = '';

  puedeEditar = signal(false);

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    this.verificarPermisos();
    this.cargarEstado();
  }

  private verificarPermisos(): void {
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['estado_transitorio:editar', 'estado_transitorio:gestionar'])
    );
  }

  private cargarEstado(): void {
    this.loading.set(true);
    this.error.set('');

    this.service.obtenerEstadoTransitorio(this.id).subscribe({
      next: (data) => {
        this.estado.set(data);
        this.loading.set(false);

        // Si el alcance es por grupos, cargar los grupos del establecimiento
        if (data.alcance_tipo === 'Grupos' && data.grupos_afectados && data.grupos_afectados.length > 0) {
          this.cargarGrupos(data.establecimiento.codigo, data.grupos_afectados);
        }
      },
      error: (err) => {
        this.error.set('Error al cargar el estado transitorio');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  private cargarGrupos(codigoEstablecimiento: string, gruposIds: number[]): void {
    this.loadingGrupos.set(true);

    this.grupoService.getGruposPorEstablecimiento(codigoEstablecimiento).subscribe({
      next: (todosGrupos) => {
        // Filtrar solo los grupos afectados
        const gruposAfectados = todosGrupos.filter(g => gruposIds.includes(g.id_grupo));
        this.grupos.set(gruposAfectados);
        this.loadingGrupos.set(false);
      },
      error: (err) => {
        console.error('Error al cargar grupos:', err);
        this.loadingGrupos.set(false);
      }
    });
  }

  getTipoEstadoLabel(tipoEstado: string): string {
    return getTipoEstadoLabel(tipoEstado as any);
  }

  formatearFecha(fecha: string | null): string {
    if (!fecha) return 'Sin fecha definida';
    const date = new Date(fecha);
    return date.toLocaleDateString('es-CL', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  volver(): void {
    this.location.back();
  }
}
