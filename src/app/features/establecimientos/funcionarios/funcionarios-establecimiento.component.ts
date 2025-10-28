import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Establecimiento } from '../../../core/models/establecimiento.model';

@Component({
  selector: 'app-funcionarios-establecimiento',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './funcionarios-establecimiento.component.html'
})
export class FuncionariosEstablecimientoComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly establecimientoService = inject(EstablecimientoService);
  private readonly authService = inject(AuthService);

  establecimiento = signal<Establecimiento | null>(null);
  funcionarios = signal<any[]>([]);
  loading = signal(true);
  loadingFuncionarios = signal(false);
  error = signal('');
  codigo = '';

  puedeGestionarFuncionarios = signal(false);

  ngOnInit(): void {
    this.codigo = this.route.snapshot.paramMap.get('codigo') || '';
    this.verificarPermisos();
    this.cargarEstablecimiento();
    // TODO: Implementar cuando exista el servicio para obtener funcionarios por establecimiento
    // this.cargarFuncionarios();
  }

  private verificarPermisos(): void {
    this.puedeGestionarFuncionarios.set(
      this.authService.hasAnyPermission(['funcionario:crear', 'funcionario:gestionar', 'establecimiento:gestionar'])
    );
  }

  private cargarEstablecimiento(): void {
    this.loading.set(true);
    this.error.set('');

    this.establecimientoService.getEstablecimiento(this.codigo).subscribe({
      next: (data) => {
        this.establecimiento.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar el establecimiento');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  volverADetalle(): void {
    this.router.navigate(['/establecimientos', this.codigo]);
  }

  agregarFuncionario(): void {
    // TODO: Navegar a página de agregar funcionario con establecimiento preseleccionado
    this.router.navigate(['/funcionarios/crear'], {
      queryParams: { establecimiento: this.codigo }
    });
  }

  verDetalles(funcionarioId: number): void {
    this.router.navigate(['/funcionarios', funcionarioId]);
  }
}
