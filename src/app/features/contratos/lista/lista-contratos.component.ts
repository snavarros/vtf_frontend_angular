import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ContratoService } from '../../../core/services/contrato.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Contrato } from '../../../core/models/contrato.model';

@Component({
  selector: 'app-lista-contratos',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-contratos.component.html'
})
export class ListaContratosComponent implements OnInit {
  private readonly contratoService = inject(ContratoService);
  private readonly authService = inject(AuthService);

  contratos = signal<Contrato[]>([]);
  loading = signal(true);
  error = signal('');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  ngOnInit(): void {
    this.verificarPermisos();
    this.cargarContratos();
  }

  private verificarPermisos(): void {
    this.puedeCrear.set(
      this.authService.hasAnyPermission(['contrato:crear', 'contrato:gestionar'])
    );
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['contrato:editar', 'contrato:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['contrato:eliminar', 'contrato:gestionar'])
    );
  }

  private cargarContratos(): void {
    this.loading.set(true);
    this.error.set('');

    this.contratoService.getContratos().subscribe({
      next: (data) => {
        this.contratos.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar los contratos');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  eliminarContrato(id: string, funcionarioNombre: string): void {
    if (!this.puedeEliminar()) {
      alert('No tienes permisos para eliminar contratos');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar el contrato de "${funcionarioNombre}"?`)) {
      this.contratoService.eliminarContrato(id).subscribe({
        next: () => {
          this.cargarContratos();
        },
        error: (err) => {
          alert('Error al eliminar el contrato');
          console.error('Error:', err);
        }
      });
    }
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP'
    }).format(value);
  }
}
