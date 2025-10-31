import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { UsuarioService } from '../../../core/services/usuario.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Usuario } from '../../../core/models/usuario.model';

@Component({
  selector: 'app-detalle-usuario',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './detalle-usuario.component.html'
})
export class DetalleUsuarioComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly usuarioService = inject(UsuarioService);
  private readonly authService = inject(AuthService);

  usuario = signal<Usuario | null>(null);
  loading = signal(true);
  error = signal('');
  usuarioId = '';

  puedeEditar = signal(false);

  ngOnInit(): void {
    this.usuarioId = this.route.snapshot.paramMap.get('id') || '';
    this.verificarPermisos();
    this.cargarUsuario();
  }

  private verificarPermisos(): void {
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['usuario:editar', 'usuario:gestionar'])
    );
  }

  private cargarUsuario(): void {
    this.loading.set(true);
    this.error.set('');

    this.usuarioService.getUsuario(this.usuarioId).subscribe({
      next: (data) => {
        this.usuario.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar el usuario');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  volver(): void {
    this.router.navigate(['/usuarios']);
  }

  editar(): void {
    this.router.navigate(['/usuarios/editar', this.usuarioId]);
  }
}
