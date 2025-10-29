import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { ContratoService } from '../../../core/services/contrato.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Establecimiento } from '../../../core/models/establecimiento.model';
import { Contrato } from '../../../core/models/contrato.model';
import { forkJoin } from 'rxjs';

interface FuncionarioConContrato {
  funcionario_id: string;
  funcionario_nombre: string;
  contratos: Contrato[];
  contrato_activo: Contrato | null;
}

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
  private readonly contratoService = inject(ContratoService);
  private readonly authService = inject(AuthService);

  establecimiento = signal<Establecimiento | null>(null);
  funcionarios = signal<FuncionarioConContrato[]>([]);
  loading = signal(true);
  loadingFuncionarios = signal(false);
  error = signal('');
  codigo = '';

  puedeGestionarFuncionarios = signal(false);

  // Computed: Contar contratos activos
  contratosActivos = computed(() =>
    this.funcionarios().filter(f => f.contrato_activo !== null).length
  );

  ngOnInit(): void {
    this.codigo = this.route.snapshot.paramMap.get('codigo') || '';
    this.verificarPermisos();
    this.cargarDatos();
  }

  private verificarPermisos(): void {
    this.puedeGestionarFuncionarios.set(
      this.authService.hasAnyPermission(['funcionario:crear', 'funcionario:gestionar', 'establecimiento:gestionar'])
    );
  }

  private cargarDatos(): void {
    this.loading.set(true);
    this.error.set('');

    forkJoin({
      establecimiento: this.establecimientoService.getEstablecimiento(this.codigo),
      contratos: this.contratoService.getContratos()
    }).subscribe({
      next: ({ establecimiento, contratos }) => {
        this.establecimiento.set(establecimiento);

        // Filtrar contratos por establecimiento y agrupar por funcionario
        const contratosFiltrados = contratos.filter(
          c => c.establecimiento_codigo === this.codigo
        );

        // Agrupar contratos por funcionario
        const funcionariosMap = new Map<string, FuncionarioConContrato>();

        contratosFiltrados.forEach(contrato => {
          const funcionarioId = contrato.funcionario_id;

          if (!funcionariosMap.has(funcionarioId)) {
            funcionariosMap.set(funcionarioId, {
              funcionario_id: funcionarioId,
              funcionario_nombre: contrato.funcionario_nombre_completo,
              contratos: [],
              contrato_activo: null
            });
          }

          const funcionario = funcionariosMap.get(funcionarioId)!;
          funcionario.contratos.push(contrato);

          // Identificar contrato activo
          if (contrato.activo && !funcionario.contrato_activo) {
            funcionario.contrato_activo = contrato;
          }
        });

        // Convertir Map a array y ordenar por nombre
        const funcionariosArray = Array.from(funcionariosMap.values())
          .sort((a, b) => a.funcionario_nombre.localeCompare(b.funcionario_nombre));

        this.funcionarios.set(funcionariosArray);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar los datos');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  volverADetalle(): void {
    this.router.navigate(['/establecimientos', this.codigo]);
  }

  agregarFuncionario(): void {
    this.router.navigate(['/funcionarios/crear'], {
      queryParams: { establecimiento: this.codigo }
    });
  }

  verDetalles(funcionarioId: string): void {
    this.router.navigate(['/funcionarios', funcionarioId]);
  }

  formatearFecha(fecha: string | null): string {
    if (!fecha) return 'Indefinido';
    const date = new Date(fecha);
    return new Intl.DateTimeFormat('es-CL').format(date);
  }
}
