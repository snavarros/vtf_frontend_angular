import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FuncionarioService } from '../../../core/services/funcionario.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Funcionario } from '../../../core/models/funcionario.model';

@Component({
  selector: 'app-lista-funcionarios',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-funcionarios.component.html'
})
export class ListaFuncionariosComponent implements OnInit {
  private readonly funcionarioService = inject(FuncionarioService);
  private readonly authService = inject(AuthService);

  funcionarios = signal<Funcionario[]>([]);
  loading = signal(true);
  error = signal('');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  ngOnInit(): void {
    this.verificarPermisos();
    this.cargarFuncionarios();
  }

  private verificarPermisos(): void {
    this.puedeCrear.set(
      this.authService.hasAnyPermission(['funcionario:crear', 'funcionario:gestionar'])
    );
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['funcionario:editar', 'funcionario:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['funcionario:eliminar', 'funcionario:gestionar'])
    );
  }

  private cargarFuncionarios(): void {
    this.loading.set(true);
    this.error.set('');

    this.funcionarioService.getFuncionarios().subscribe({
      next: (data) => {
        this.funcionarios.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar los funcionarios');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  eliminarFuncionario(id: string, nombre: string, apellido: string): void {
    if (!this.puedeEliminar()) {
      alert('No tienes permisos para eliminar funcionarios');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar al funcionario "${nombre} ${apellido}"?`)) {
      this.funcionarioService.eliminarFuncionario(id).subscribe({
        next: () => {
          this.cargarFuncionarios();
        },
        error: (err) => {
          alert('Error al eliminar el funcionario');
          console.error('Error:', err);
        }
      });
    }
  }
}
