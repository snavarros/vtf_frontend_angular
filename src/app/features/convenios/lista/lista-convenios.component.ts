import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ConvenioService } from '../../../core/services/convenio.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Convenio } from '../../../core/models/convenio.model';

@Component({
  selector: 'app-lista-convenios',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-convenios.component.html',
  styleUrl: './lista-convenios.component.css'
})
export class ListaConveniosComponent implements OnInit {
  private readonly convenioService = inject(ConvenioService);
  private readonly authService = inject(AuthService);

  convenios = signal<Convenio[]>([]);
  loading = signal(true);
  error = signal('');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  ngOnInit(): void {
    this.verificarPermisos();
    this.cargarConvenios();
  }

  private verificarPermisos(): void {
    this.puedeCrear.set(
      this.authService.hasAnyPermission(['convenio:crear', 'convenio:gestionar'])
    );
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['convenio:actualizar', 'convenio:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['convenio:eliminar', 'convenio:gestionar'])
    );
  }

  private cargarConvenios(): void {
    this.loading.set(true);
    this.error.set('');

    this.convenioService.getConvenios().subscribe({
      next: (data) => {
        this.convenios.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar los convenios');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  eliminarConvenio(id: number, nombre: string): void {
    if (!this.puedeEliminar()) {
      alert('No tienes permisos para eliminar convenios');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar el convenio "${nombre}"?`)) {
      this.convenioService.eliminarConvenio(id).subscribe({
        next: () => {
          this.cargarConvenios();
        },
        error: (err) => {
          alert('Error al eliminar el convenio');
          console.error('Error:', err);
        }
      });
    }
  }

  formatearMonto(monto: number): string {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP'
    }).format(monto);
  }

  formatearFecha(fecha: string): string {
    const date = new Date(fecha);
    return new Intl.DateTimeFormat('es-CL').format(date);
  }
}
