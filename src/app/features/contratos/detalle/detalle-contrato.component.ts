import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { ContratoService } from '../../../core/services/contrato.service';
import { FuncionarioService } from '../../../core/services/funcionario.service';
import { EntidadService } from '../../../core/services/entidad.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Contrato } from '../../../core/models/contrato.model';
import { forkJoin } from 'rxjs';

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
  private readonly funcionarioService = inject(FuncionarioService);
  private readonly entidadService = inject(EntidadService);
  private readonly authService = inject(AuthService);

  contrato = signal<Contrato | null>(null);
  funcionarioRut = signal<string>('');
  entidadRegionalRut = signal<string>('');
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

        // Cargar RUT del funcionario y entidad regional en paralelo
        forkJoin({
          funcionario: this.funcionarioService.getFuncionario(contrato.funcionario_id),
          entidadRegional: this.entidadService.getEntidadRegional(contrato.entidad_regional_id)
        }).subscribe({
          next: ({ funcionario, entidadRegional }) => {
            this.funcionarioRut.set(funcionario.rut);
            this.entidadRegionalRut.set(entidadRegional.entidad.rut);
            this.loading.set(false);
          },
          error: (err) => {
            console.error('Error al cargar datos adicionales:', err);
            this.loading.set(false);
          }
        });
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
    this.tabActual.set(tab);
  }

  formatearFecha(fecha: string | null): string {
    if (!fecha) return 'N/A';
    const date = new Date(fecha);
    return new Intl.DateTimeFormat('es-CL').format(date);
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
      this.router.navigate(['/funcionarios', this.contrato()!.funcionario_id]);
    }
  }

  verEstablecimiento(): void {
    if (this.contrato()) {
      this.router.navigate(['/establecimientos', this.contrato()!.establecimiento_codigo]);
    }
  }

  verEntidadRegional(): void {
    if (this.contrato()) {
      this.router.navigate(['/entidades-regionales', this.contrato()!.entidad_regional_id]);
    }
  }
}
