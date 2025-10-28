import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { FuncionarioService } from '../../../core/services/funcionario.service';
import { ComunaService } from '../../../core/services/comuna.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Funcionario } from '../../../core/models/funcionario.model';
import { Comuna } from '../../../core/models/comuna.model';

@Component({
  selector: 'app-detalle-funcionario',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './detalle-funcionario.component.html'
})
export class DetalleFuncionarioComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly funcionarioService = inject(FuncionarioService);
  private readonly comunaService = inject(ComunaService);
  private readonly authService = inject(AuthService);

  funcionario = signal<Funcionario | null>(null);
  comuna = signal<Comuna | null>(null);
  loading = signal(true);
  loadingComuna = signal(false);
  error = signal('');
  id = '';

  puedeEditar = signal(false);

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    this.verificarPermisos();
    this.cargarFuncionario();
  }

  private verificarPermisos(): void {
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['funcionario:editar', 'funcionario:gestionar'])
    );
  }

  private cargarFuncionario(): void {
    this.loading.set(true);
    this.error.set('');

    this.funcionarioService.getFuncionario(this.id).subscribe({
      next: (data) => {
        this.funcionario.set(data);
        this.loading.set(false);
        this.cargarComuna(data.comuna.id);
      },
      error: (err) => {
        this.error.set('Error al cargar el funcionario');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  private cargarComuna(comunaId: number): void {
    this.loadingComuna.set(true);

    const id = typeof comunaId === 'string' ? parseInt(comunaId, 10) : comunaId;

    this.comunaService.getComuna(id).subscribe({
      next: (data) => {
        this.comuna.set(data);
        this.loadingComuna.set(false);
      },
      error: (err) => {
        console.error('Error al cargar comuna:', err);
        this.loadingComuna.set(false);
      }
    });
  }

  volver(): void {
    this.location.back();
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
   * Formatea el sexo para visualización
   */
  formatearSexo(sexo: string): string {
    const sexos: Record<string, string> = {
      'M': 'Masculino',
      'F': 'Femenino',
      'O': 'Otro'
    };
    return sexos[sexo] || sexo;
  }
}
