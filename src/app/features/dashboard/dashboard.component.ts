import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { EntidadService } from '../../core/services/entidad.service';
import { EstablecimientoService } from '../../core/services/establecimiento.service';
import { ConvenioService } from '../../core/services/convenio.service';
import { NavbarComponent } from '../../core/components/navbar/navbar.component';
import { FuncionarioService } from '../../core/services/funcionario.service';
import { ContratoService } from '../../core/services/contrato.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly entidadService = inject(EntidadService);
  private readonly establecimientoService = inject(EstablecimientoService);
  private readonly convenioService = inject(ConvenioService);
  private readonly funcionarioService = inject(FuncionarioService)
  private readonly contratoService = inject(ContratoService)

  currentUser = this.authService.currentUser;
  loading = signal(true);

  // Totales
  totalEntidades = signal<number>(0);
  totalEntidadesRegionales = signal<number>(0);
  totalEstablecimientos = signal<number>(0);
  totalConvenios = signal<number>(0);
  totalFuncionarios = signal<number>(0);
  totalContratos = signal<number>(0);

  ngOnInit(): void {
    // Forzar la carga del perfil si no está disponible
    if (!this.currentUser()) {
      this.authService.loadUserProfile().subscribe({
        next: () => {
          this.loading.set(false);
          this.cargarDatos();
        },
        error: () => this.loading.set(false)
      });
    } else {
      this.loading.set(false);
      this.cargarDatos();
    }
  }

  private cargarDatos(): void {
    const user = this.currentUser();
    if (!user) return;

    // Cargar establecimientos si tiene permisos (usar permisos en singular)
    if (this.authService.hasAnyPermission(['establecimiento:leer', 'establecimiento:gestionar'])) {
      this.establecimientoService.getEstablecimientos().subscribe({
        next: (establecimientos) => this.totalEstablecimientos.set(establecimientos.length),
        error: () => this.totalEstablecimientos.set(0)
      });
    }

    // Cargar entidades si tiene permisos (usar permisos en singular)
    if (this.authService.hasAnyPermission(['entidad:leer', 'entidad:gestionar'])) {
      this.entidadService.getEntidades().subscribe({
        next: (entidades) => this.totalEntidades.set(entidades.length),
        error: () => this.totalEntidades.set(0)
      });
    }

    // Cargar entidades_regionales si tiene permisos (usar permisos en singular)
    if (this.authService.hasAnyPermission(['entidad:leer', 'entidad:gestionar'])) {
      this.entidadService.getEntidadesRegionales().subscribe({
        next: (entidades) => this.totalEntidadesRegionales.set(entidades.length),
        error: () => this.totalEntidadesRegionales.set(0)
      });
    }

    // Cargar convenios si tiene permisos
    if (this.authService.hasAnyPermission(['convenio:leer', 'convenio:gestionar'])) {
      this.convenioService.getConvenios().subscribe({
        next: (convenios) => this.totalConvenios.set(convenios.length),
        error: () => this.totalConvenios.set(0)
      });
    }

    // Cargar funcionarios si tiene permisos
    if (this.authService.hasAnyPermission(['funcionario:leer', 'funcionario:gestionar'])) {
      this.funcionarioService.getFuncionarios().subscribe({
        next: (funcionarios) => this.totalFuncionarios.set(funcionarios.length),
        error: () => this.totalFuncionarios.set(0)
      });
    }

    // Cargar contratos si tiene permisos
    if (this.authService.hasAnyPermission(['contrato:leer', 'contrato:gestionar'])) {
      this.contratoService.getContratos().subscribe({
        next: (contratos) => this.totalContratos.set(contratos.length),
        error: () => this.totalContratos.set(0)
      });
    }
  }

  logout(): void {
    this.authService.logout();
  }
}
