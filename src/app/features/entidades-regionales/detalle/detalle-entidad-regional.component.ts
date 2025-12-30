import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { EntidadService } from '../../../core/services/entidad.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { EntidadRegional } from '../../../core/models/entidad.model';
import { Establecimiento } from '../../../core/models/establecimiento.model';

@Component({
  selector: 'app-detalle-entidad-regional',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './detalle-entidad-regional.component.html'
})
export class DetalleEntidadRegionalComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly entidadService = inject(EntidadService);
  private readonly authService = inject(AuthService);

  entidadRegional = signal<EntidadRegional | null>(null);
  loading = signal(true);
  error = signal('');
  id = '';

  puedeEditar = signal(false);

  // Sistema de tabs
  tabActual = signal<string>('informacion-basica');

  // Establecimientos relacionados
  establecimientos = signal<Establecimiento[]>([]);
  loadingEstablecimientos = signal(false);

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    this.verificarPermisos();
    this.cargarEntidadRegional();
  }

  private verificarPermisos(): void {
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['entidad:editar', 'entidad:gestionar'])
    );
  }

  private cargarEntidadRegional(): void {
    this.loading.set(true);
    this.error.set('');

    this.entidadService.getEntidadRegional(this.id).subscribe({
      next: (data) => {
        this.entidadRegional.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar la entidad regional');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  volver(): void {
    this.location.back();
  }

  cambiarTab(tab: string): void {
    // Si es una tab de navegación a documentos, redirigir
    if (tab === 'documentos') {
      this.router.navigate(['/entidades-regionales', this.id, 'documentos']);
      return;
    }

    this.tabActual.set(tab);

    // Cargar datos según la tab seleccionada
    if (tab === 'establecimientos' && this.establecimientos().length === 0) {
      this.cargarEstablecimientos();
    }
  }

  private cargarEstablecimientos(): void {
    this.loadingEstablecimientos.set(true);
    this.entidadService.getEstablecimientosByEntidadRegional(this.id).subscribe({
      next: (data) => {
        this.establecimientos.set(data);
        this.loadingEstablecimientos.set(false);
      },
      error: (err) => {
        console.error('Error al cargar establecimientos:', err);
        this.loadingEstablecimientos.set(false);
      }
    });
  }

  /**
   * Formatea una fecha ISO 8601 a formato chileno (dd-mm-yyyy)
   */
  formatearFecha(fecha: string | null): string {
    if (!fecha) return 'N/A';

    // Extraer solo la fecha (YYYY-MM-DD) del string
    const soloFecha = fecha.split('T')[0].split(' ')[0];
    const [year, month, day] = soloFecha.split('-');

    // Retornar en formato chileno dd-mm-yyyy
    return `${day}-${month}-${year}`;
  }

  /**
   * Formatea el tipo de entidad para visualización
   */
  formatearTipoEntidad(tipo: string): string {
    const tipos: Record<string, string> = {
      'ONG': 'ONG',
      'Municipalidad': 'Municipalidad',
      'CorporacionMunicipal': 'Corporación Municipal',
      'UniversidadPrivada': 'Universidad Privada',
      'SLEP': 'SLEP',
      'UniversidadEstatal': 'Universidad Estatal'
    };
    return tipos[tipo] || tipo;
  }
}
