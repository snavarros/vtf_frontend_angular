import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { ContratoService } from '../../../core/services/contrato.service';
import { FuncionarioService } from '../../../core/services/funcionario.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Establecimiento } from '../../../core/models/establecimiento.model';
import { Contrato } from '../../../core/models/contrato.model';
import { forkJoin } from 'rxjs';
import * as XLSX from 'xlsx';

type SortField = 'nombre' | 'rut' | 'contratos';

interface FuncionarioConContrato {
  funcionario_id: string;
  funcionario_rut: string;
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
  private readonly funcionarioService = inject(FuncionarioService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  establecimiento = signal<Establecimiento | null>(null);
  funcionariosOriginales = signal<FuncionarioConContrato[]>([]);
  loading = signal(true);
  error = signal('');
  codigo = '';

  // Filtros
  filtroTexto = signal<string>('');
  filtroEstadoContrato = signal<string>('todos'); // todos, activo, inactivo
  filtroTipoContrato = signal<string>('todos');

  // Ordenamiento
  sortField = signal<SortField>('nombre');
  sortDirection = signal<'asc' | 'desc'>('asc');

  puedeGestionarFuncionarios = signal(false);

  // Computed: Lista filtrada y ordenada
  funcionarios = computed(() => {
    let resultado = [...this.funcionariosOriginales()];

    // Aplicar filtro de texto
    const texto = this.filtroTexto().toLowerCase().trim();
    if (texto) {
      resultado = resultado.filter(func =>
        func.funcionario_nombre.toLowerCase().includes(texto) ||
        func.funcionario_rut.toLowerCase().includes(texto)
      );
    }

    // Aplicar filtro de estado de contrato
    if (this.filtroEstadoContrato() !== 'todos') {
      const tieneActivo = this.filtroEstadoContrato() === 'activo';
      resultado = resultado.filter(func =>
        tieneActivo ? func.contrato_activo !== null : func.contrato_activo === null
      );
    }

    // Aplicar filtro de tipo de contrato
    if (this.filtroTipoContrato() !== 'todos') {
      resultado = resultado.filter(func =>
        func.contrato_activo && func.contrato_activo.tipo_contrato === this.filtroTipoContrato()
      );
    }

    // Aplicar ordenamiento
    const field = this.sortField();
    const direction = this.sortDirection();

    resultado.sort((a, b) => {
      let valueA: string | number;
      let valueB: string | number;

      switch (field) {
        case 'nombre':
          valueA = a.funcionario_nombre.toLowerCase();
          valueB = b.funcionario_nombre.toLowerCase();
          break;
        case 'rut':
          valueA = a.funcionario_rut.toLowerCase();
          valueB = b.funcionario_rut.toLowerCase();
          break;
        case 'contratos':
          valueA = a.contratos.length;
          valueB = b.contratos.length;
          break;
        default:
          valueA = a.funcionario_nombre.toLowerCase();
          valueB = b.funcionario_nombre.toLowerCase();
      }

      if (valueA < valueB) return direction === 'asc' ? -1 : 1;
      if (valueA > valueB) return direction === 'asc' ? 1 : -1;
      return 0;
    });

    return resultado;
  });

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

        // Filtrar contratos por establecimiento
        const contratosFiltrados = contratos.filter(
          c => c.establecimiento_codigo === this.codigo
        );

        // Obtener IDs únicos de funcionarios
        const funcionariosIds = [...new Set(contratosFiltrados.map(c => c.funcionario_id))];

        if (funcionariosIds.length === 0) {
          this.funcionariosOriginales.set([]);
          this.loading.set(false);
          return;
        }

        // Obtener datos completos de todos los funcionarios en paralelo
        const funcionariosRequests = funcionariosIds.map(id =>
          this.funcionarioService.getFuncionario(id)
        );

        forkJoin(funcionariosRequests).subscribe({
          next: (funcionariosData) => {
            // Crear Map con datos completos de funcionarios
            const funcionariosMap = new Map<string, FuncionarioConContrato>();

            funcionariosData.forEach(funcionario => {
              funcionariosMap.set(funcionario.id, {
                funcionario_id: funcionario.id,
                funcionario_rut: funcionario.rut,
                funcionario_nombre: `${funcionario.nombre} ${funcionario.primer_apellido} ${funcionario.segundo_apellido || ''}`.trim(),
                contratos: [],
                contrato_activo: null
              });
            });

            // Asignar contratos a cada funcionario
            contratosFiltrados.forEach(contrato => {
              const funcionario = funcionariosMap.get(contrato.funcionario_id);
              if (funcionario) {
                funcionario.contratos.push(contrato);

                // Identificar contrato activo
                if (contrato.activo && !funcionario.contrato_activo) {
                  funcionario.contrato_activo = contrato;
                }
              }
            });

            // Convertir Map a array
            const funcionariosArray = Array.from(funcionariosMap.values());

            this.funcionariosOriginales.set(funcionariosArray);
            this.loading.set(false);
          },
          error: (err) => {
            this.error.set('Error al cargar los datos de los funcionarios');
            this.loading.set(false);
            console.error('Error:', err);
          }
        });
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

  sortBy(field: SortField): void {
    if (this.sortField() === field) {
      // Toggle direction
      this.sortDirection.set(this.sortDirection() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortField.set(field);
      this.sortDirection.set('asc');
    }
  }

  onFiltroTextoInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filtroTexto.set(value);
  }

  limpiarFiltros(): void {
    this.filtroTexto.set('');
    this.filtroEstadoContrato.set('todos');
    this.filtroTipoContrato.set('todos');
  }

  get tieneFiltrosActivos(): boolean {
    return this.filtroTexto() !== '' ||
           this.filtroEstadoContrato() !== 'todos' ||
           this.filtroTipoContrato() !== 'todos';
  }

  exportarAExcel(): void {
    const funcionariosAExportar = this.funcionarios();

    if (funcionariosAExportar.length === 0) {
      this.notificationService.warning('No hay datos', 'No hay funcionarios para exportar');
      return;
    }

    // Preparar los datos para Excel
    const datosExcel = funcionariosAExportar.map(func => ({
      'ID Funcionario': func.funcionario_id,
      'RUT': func.funcionario_rut,
      'Nombre Completo': func.funcionario_nombre,
      'Total Contratos': func.contratos.length,
      'Tiene Contrato Activo': func.contrato_activo ? 'Sí' : 'No',
      'Tipo Contrato Activo': func.contrato_activo?.tipo_contrato || '-',
      'Fecha Inicio Contrato': func.contrato_activo ? func.contrato_activo.fecha_inicio : '-',
      'Fecha Término Contrato': func.contrato_activo ? (func.contrato_activo.fecha_termino || 'Indefinido') : '-',
      'Sueldo Base': func.contrato_activo ? func.contrato_activo.sueldo_base : '-',
      'Establecimiento': this.establecimiento()?.nombre || ''
    }));

    // Crear libro de trabajo
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(datosExcel);
    const workbook: XLSX.WorkBook = {
      Sheets: { 'Funcionarios': worksheet },
      SheetNames: ['Funcionarios']
    };

    // Ajustar anchos de columnas
    const wscols = [
      { wch: 36 }, // ID Funcionario
      { wch: 15 }, // RUT
      { wch: 40 }, // Nombre Completo
      { wch: 15 }, // Total Contratos
      { wch: 20 }, // Tiene Contrato Activo
      { wch: 20 }, // Tipo Contrato Activo
      { wch: 20 }, // Fecha Inicio
      { wch: 20 }, // Fecha Término
      { wch: 15 }, // Sueldo Base
      { wch: 40 }, // Establecimiento
    ];
    worksheet['!cols'] = wscols;

    // Generar nombre de archivo con fecha
    const fecha = new Date().toISOString().split('T')[0];
    const establecimientoNombre = this.establecimiento()?.nombre.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'establecimiento';
    const filtrosActivos = this.tieneFiltrosActivos ? '_filtrado' : '';
    const nombreArchivo = `funcionarios_${establecimientoNombre}${filtrosActivos}_${fecha}.xlsx`;

    // Descargar archivo
    XLSX.writeFile(workbook, nombreArchivo);
    this.notificationService.success('Excel exportado', `Se ha exportado ${funcionariosAExportar.length} funcionario${funcionariosAExportar.length !== 1 ? 's' : ''}`);
  }
}
