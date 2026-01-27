import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { ContratoService } from '../../../core/services/contrato.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Contrato } from '../../../core/models/contrato.model';

@Component({
  selector: 'app-detalle-contrato',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './detalle-contrato.component.html'
})
export class DetalleContratoComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly contratoService = inject(ContratoService);
  private readonly authService = inject(AuthService);

  contrato = signal<Contrato | null>(null);
  loading = signal(true);
  error = signal('');
  id = '';

  puedeEditar = signal(false);

  // Sistema de tabs
  tabActual = signal<string>('informacion-general');

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    this.verificarPermisos();
    this.cargarContrato();
  }

  private verificarPermisos(): void {
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['contrato:editar', 'contrato:gestionar'])
    );
  }

  private cargarContrato(): void {
    this.loading.set(true);
    this.error.set('');

    this.contratoService.getContrato(this.id).subscribe({
      next: (contrato) => {
        this.contrato.set(contrato);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar el contrato');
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
      this.router.navigate(['/contratos', this.id, 'documentos']);
      return;
    }
    // Para tabs normales, simplemente cambiar la tab activa
    this.tabActual.set(tab);
  }

  formatearFecha(fecha: string | null): string {
    if (!fecha) return 'N/A';
    const soloFecha = fecha.split('T')[0];
    const [year, month, day] = soloFecha.split('-');
    return `${day}-${month}-${year}`;
  }

  formatearHora(hora: string): string {
    if (!hora) return 'N/A';
    // Formato HH:MM:SS a HH:MM
    return hora.substring(0, 5);
  }

  formatearMoneda(valor: number): string {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP'
    }).format(valor);
  }

  verFuncionario(): void {
    if (this.contrato()) {
      this.router.navigate(['/funcionarios', this.contrato()!.funcionario.id]);
    }
  }

  verEstablecimiento(): void {
    if (this.contrato()) {
      this.router.navigate(['/establecimientos', this.contrato()!.establecimiento.codigo]);
    }
  }

  verEntidadRegional(): void {
    if (this.contrato()) {
      this.router.navigate(['/entidades-regionales', this.contrato()!.entidad_regional.id]);
    }
  }
}
