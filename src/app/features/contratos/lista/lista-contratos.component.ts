import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ContratoService } from '../../../core/services/contrato.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Contrato, TipoContrato } from '../../../core/models/contrato.model';
import * as XLSX from 'xlsx';

type SortField = 'funcionario' | 'establecimiento' | 'fecha_inicio' | 'tipo_contrato' | 'remuneracion_contractual';
type SortDirection = 'asc' | 'desc';

@Component({
  selector: 'app-lista-contratos',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-contratos.component.html'
})
export class ListaContratosComponent implements OnInit {
  private readonly contratoService = inject(ContratoService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  // Datos originales
  contratosOriginales = signal<Contrato[]>([]);
  loading = signal(true);
  error = signal('');

  // Filtros
  filtroTipoContrato = signal<string>('todos');
  filtroEstado = signal<string>('todos');
  filtroTexto = signal<string>('');

  // Ordenamiento
  sortField = signal<SortField>('funcionario');
  sortDirection = signal<SortDirection>('asc');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  // Computed: Lista filtrada y ordenada
  contratos = computed(() => {
    let resultado = [...this.contratosOriginales()];

    // Aplicar filtro de texto
    const texto = this.filtroTexto().toLowerCase().trim();
    if (texto) {
      resultado = resultado.filter(contrato => {
        const nombreCompleto = `${contrato.funcionario.nombre} ${contrato.funcionario.primer_apellido} ${contrato.funcionario.segundo_apellido || ''}`.trim();
        return nombreCompleto.toLowerCase().includes(texto) ||
          contrato.funcionario.rut.toLowerCase().includes(texto) ||
          contrato.establecimiento.nombre.toLowerCase().includes(texto) ||
          contrato.entidad_regional.entidad.nombre.toLowerCase().includes(texto) ||
          contrato.establecimiento.codigo.toLowerCase().includes(texto);
      });
    }

    // Aplicar filtro de tipo de contrato
    if (this.filtroTipoContrato() !== 'todos') {
      resultado = resultado.filter(contrato => contrato.tipo_contrato === this.filtroTipoContrato());
    }

    // Aplicar filtro de estado
    if (this.filtroEstado() !== 'todos') {
      const activo = this.filtroEstado() === 'activo';
      resultado = resultado.filter(contrato => contrato.activo === activo);
    }

    // Aplicar ordenamiento
    const field = this.sortField();
    const direction = this.sortDirection();

    resultado.sort((a, b) => {
      let valueA: string | number;
      let valueB: string | number;

      switch (field) {
        case 'funcionario':
          valueA = `${a.funcionario.nombre} ${a.funcionario.primer_apellido}`.toLowerCase();
          valueB = `${b.funcionario.nombre} ${b.funcionario.primer_apellido}`.toLowerCase();
          break;
        case 'establecimiento':
          valueA = a.establecimiento.nombre.toLowerCase();
          valueB = b.establecimiento.nombre.toLowerCase();
          break;
        case 'fecha_inicio':
          valueA = a.fecha_inicio;
          valueB = b.fecha_inicio;
          break;
        case 'tipo_contrato':
          valueA = a.tipo_contrato.toLowerCase();
          valueB = b.tipo_contrato.toLowerCase();
          break;
        case 'remuneracion_contractual':
          valueA = a.remuneracion_contractual;
          valueB = b.remuneracion_contractual;
          break;
        default:
          valueA = `${a.funcionario.nombre} ${a.funcionario.primer_apellido}`.toLowerCase();
          valueB = `${b.funcionario.nombre} ${b.funcionario.primer_apellido}`.toLowerCase();
      }

      if (valueA < valueB) return direction === 'asc' ? -1 : 1;
      if (valueA > valueB) return direction === 'asc' ? 1 : -1;
      return 0;
    });

    return resultado;
  });

  // Computed: Tipos de contrato únicos
  tiposContratoUnicos = computed(() => {
    const tipos = new Set(this.contratosOriginales().map(c => c.tipo_contrato));
    return Array.from(tipos).sort();
  });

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
        this.contratosOriginales.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Error al cargar los contratos');
        this.loading.set(false);
      }
    });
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
    this.filtroTipoContrato.set('todos');
    this.filtroEstado.set('todos');
    this.filtroTexto.set('');
  }

  get tieneFiltrosActivos(): boolean {
    return this.filtroTipoContrato() !== 'todos' ||
           this.filtroEstado() !== 'todos' ||
           this.filtroTexto() !== '';
  }

  exportarAExcel(): void {
    // Obtener los contratos actuales (respetando filtros)
    const contratosAExportar = this.contratos();

    if (contratosAExportar.length === 0) {
      this.notificationService.warning('No hay datos', 'No hay contratos para exportar');
      return;
    }

    // Preparar los datos para Excel
    const datosExcel = contratosAExportar.map(contrato => {
      const nombreCompleto = `${contrato.funcionario.nombre} ${contrato.funcionario.primer_apellido} ${contrato.funcionario.segundo_apellido || ''}`.trim();
      return {
        'ID': contrato.id,
        'Funcionario': nombreCompleto,
        'RUT Funcionario': contrato.funcionario.rut,
        'Código Establecimiento': contrato.establecimiento.codigo,
        'Establecimiento': contrato.establecimiento.nombre,
        'Entidad Regional': contrato.entidad_regional.entidad.nombre,
        'Región': contrato.entidad_regional.region.nombre,
        'Fecha Inicio': contrato.fecha_inicio,
        'Fecha Término': contrato.fecha_termino || 'Sin definir',
        'Cargo': contrato.cargo,
        'Jornada Horas': contrato.jornada_horas,
        'Remuneración': contrato.remuneracion_contractual,
        'Tipo Contrato': contrato.tipo_contrato,
        'Estado': contrato.activo ? 'Activo' : 'Inactivo'
      };
    });

    // Crear libro de trabajo
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(datosExcel);
    const workbook: XLSX.WorkBook = {
      Sheets: { 'Contratos': worksheet },
      SheetNames: ['Contratos']
    };

    // Ajustar anchos de columnas
    const maxWidth = 50;
    const wscols = [
      { wch: 36 }, // ID
      { wch: maxWidth }, // Funcionario
      { wch: 15 }, // RUT Funcionario
      { wch: 20 }, // Código Establecimiento
      { wch: maxWidth }, // Establecimiento
      { wch: maxWidth }, // Entidad Regional
      { wch: 30 }, // Región
      { wch: 15 }, // Fecha Inicio
      { wch: 15 }, // Fecha Término
      { wch: 30 }, // Cargo
      { wch: 15 }, // Jornada Horas
      { wch: 15 }, // Remuneración
      { wch: 15 }, // Tipo Contrato
      { wch: 12 }, // Estado
    ];
    worksheet['!cols'] = wscols;

    // Generar nombre de archivo con fecha
    const fecha = new Date().toISOString().split('T')[0];
    const filtrosActivos = this.tieneFiltrosActivos ? '_filtrado' : '';
    const nombreArchivo = `contratos${filtrosActivos}_${fecha}.xlsx`;

    // Descargar archivo
    XLSX.writeFile(workbook, nombreArchivo);
  }

  getNombreCompleto(contrato: Contrato): string {
    return `${contrato.funcionario.nombre} ${contrato.funcionario.primer_apellido} ${contrato.funcionario.segundo_apellido || ''}`.trim();
  }

  eliminarContrato(contrato: Contrato): void {
    if (!this.puedeEliminar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para eliminar contratos');
      return;
    }

    const nombreCompleto = this.getNombreCompleto(contrato);
    if (confirm(`¿Estás seguro de eliminar el contrato de "${nombreCompleto}"?`)) {
      this.contratoService.eliminarContrato(contrato.id).subscribe({
        next: () => {
          this.notificationService.success('Contrato eliminado', `El contrato de "${nombreCompleto}" ha sido eliminado correctamente`);
          this.cargarContratos();
        },
        error: () => {
          // El error interceptor ya muestra la notificación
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
