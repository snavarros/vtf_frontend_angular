import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { FormacionInicialService } from '../../../core/services/formacion-inicial.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { FormacionInicial } from '../../../core/models/formacion-inicial.model';

@Component({
  selector: 'app-detalle-formacion-inicial',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './detalle-formacion-inicial.component.html',
  styleUrl: './detalle-formacion-inicial.component.css'
})
export class DetalleFormacionInicialComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly formacionService = inject(FormacionInicialService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  formacion = signal<FormacionInicial | null>(null);
  loading = signal(true);
  error = signal('');
  formacionId = signal<string>('');

  // Permisos
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  // Sistema de tabs
  tabActual = signal<string>('informacion-general');

  ngOnInit(): void {
    this.verificarPermisos();

    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.formacionId.set(id);
        this.cargarFormacion(id);
      }
    });
  }

  private verificarPermisos(): void {
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['formacion_inicial:editar', 'formacion_inicial:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['formacion_inicial:eliminar', 'formacion_inicial:gestionar'])
    );
  }

  private cargarFormacion(id: string): void {
    this.loading.set(true);
    this.error.set('');

    this.formacionService.getFormacionInicialPorId(id).subscribe({
      next: (data) => {
        this.formacion.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar la formación inicial');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  getNombreCompleto(): string {
    const f = this.formacion()?.funcionario;
    if (!f) return '';
    return `${f.nombre} ${f.primer_apellido} ${f.segundo_apellido || ''}`.trim();
  }

  eliminar(): void {
    if (!this.puedeEliminar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para eliminar formación inicial');
      return;
    }

    const formacion = this.formacion();
    if (!formacion) return;

    if (confirm(`¿Estás seguro de eliminar el título "${formacion.titulo}"?`)) {
      this.formacionService.eliminarFormacionInicial(this.formacionId()).subscribe({
        next: () => {
          this.notificationService.success('Formación eliminada', `El título "${formacion.titulo}" ha sido eliminado correctamente`);
          this.router.navigate(['/formacion-inicial']);
        },
        error: (err) => {
          console.error('Error:', err);
        }
      });
    }
  }

  volver(): void {
    this.router.navigate(['/formacion-inicial']);
  }

  cambiarTab(tab: string): void {
    // Si es una tab de navegación a documentos, redirigir
    if (tab === 'documentos') {
      this.router.navigate(['/formacion-inicial', this.formacionId(), 'documentos']);
      return;
    }
    // Para tabs normales, simplemente cambiar la tab activa
    this.tabActual.set(tab);
  }
}
