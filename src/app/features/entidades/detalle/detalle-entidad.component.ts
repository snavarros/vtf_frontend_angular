import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { EntidadService } from '../../../core/services/entidad.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Entidad } from '../../../core/models/entidad.model';

@Component({
  selector: 'app-detalle-entidad',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './detalle-entidad.component.html'
})
export class DetalleEntidadComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly entidadService = inject(EntidadService);
  private readonly authService = inject(AuthService);

  entidad = signal<Entidad | null>(null);
  loading = signal(true);
  error = signal('');
  id = '';

  puedeEditar = signal(false);

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    this.verificarPermisos();
    this.cargarEntidad();
  }

  private verificarPermisos(): void {
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['entidad:editar', 'entidad:gestionar'])
    );
  }

  private cargarEntidad(): void {
    this.loading.set(true);
    this.error.set('');

    this.entidadService.getEntidad(this.id).subscribe({
      next: (data) => {
        this.entidad.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar la entidad');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  volver(): void {
    this.location.back();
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
