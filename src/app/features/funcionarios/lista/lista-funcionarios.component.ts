import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FuncionarioService } from '../../../core/services/funcionario.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Funcionario } from '../../../core/models/funcionario.model';
import * as XLSX from 'xlsx';

type SortField = 'rut' | 'nombre' | 'primer_apellido' | 'email' | 'comuna';
type SortDirection = 'asc' | 'desc';

@Component({
  selector: 'app-lista-funcionarios',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './lista-funcionarios.component.html'
})
export class ListaFuncionariosComponent implements OnInit {
  private readonly funcionarioService = inject(FuncionarioService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  // Datos originales
  funcionariosOriginales = signal<Funcionario[]>([]);
  loading = signal(true);
  error = signal('');

  // Filtros
  filtroSexo = signal<string>('todos');
  filtroComuna = signal<string>('todos');
  filtroTexto = signal<string>('');

  // Ordenamiento
  sortField = signal<SortField>('nombre');
  sortDirection = signal<SortDirection>('asc');

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  // Computed: Lista filtrada y ordenada
  funcionarios = computed(() => {
    let resultado = [...this.funcionariosOriginales()];

    // Aplicar filtro de texto
    const texto = this.filtroTexto().toLowerCase().trim();
    if (texto) {
      resultado = resultado.filter(func =>
        func.nombre.toLowerCase().includes(texto) ||
        func.primer_apellido.toLowerCase().includes(texto) ||
        (func.segundo_apellido && func.segundo_apellido.toLowerCase().includes(texto)) ||
        func.rut.toLowerCase().includes(texto) ||
        func.email.toLowerCase().includes(texto) ||
        func.comuna.nombre.toLowerCase().includes(texto)
      );
    }

    // Aplicar filtro de sexo
    if (this.filtroSexo() !== 'todos') {
      resultado = resultado.filter(func => func.sexo === this.filtroSexo());
    }

    // Aplicar filtro de comuna
    if (this.filtroComuna() !== 'todos') {
      resultado = resultado.filter(func => func.comuna.nombre === this.filtroComuna());
    }

    // Aplicar ordenamiento
    const field = this.sortField();
    const direction = this.sortDirection();

    resultado.sort((a, b) => {
      let valueA: string;
      let valueB: string;

      switch (field) {
        case 'rut':
          valueA = a.rut.toLowerCase();
          valueB = b.rut.toLowerCase();
          break;
        case 'nombre':
          valueA = a.nombre.toLowerCase();
          valueB = b.nombre.toLowerCase();
          break;
        case 'primer_apellido':
          valueA = a.primer_apellido.toLowerCase();
          valueB = b.primer_apellido.toLowerCase();
          break;
        case 'email':
          valueA = a.email.toLowerCase();
          valueB = b.email.toLowerCase();
          break;
        case 'comuna':
          valueA = a.comuna.nombre.toLowerCase();
          valueB = b.comuna.nombre.toLowerCase();
          break;
        default:
          valueA = a.nombre.toLowerCase();
          valueB = b.nombre.toLowerCase();
      }

      if (valueA < valueB) return direction === 'asc' ? -1 : 1;
      if (valueA > valueB) return direction === 'asc' ? 1 : -1;
      return 0;
    });

    return resultado;
  });

  // Computed: Opciones únicas para filtros
  comunasUnicas = computed(() => {
    const comunas = new Set(this.funcionariosOriginales().map(f => f.comuna.nombre));
    return Array.from(comunas).sort();
  });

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
        this.funcionariosOriginales.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Error al cargar los funcionarios');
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
    this.filtroSexo.set('todos');
    this.filtroComuna.set('todos');
    this.filtroTexto.set('');
  }

  get tieneFiltrosActivos(): boolean {
    return this.filtroSexo() !== 'todos' ||
           this.filtroComuna() !== 'todos' ||
           this.filtroTexto() !== '';
  }

  exportarAExcel(): void {
    // Obtener los funcionarios actuales (respetando filtros)
    const funcionariosAExportar = this.funcionarios();

    if (funcionariosAExportar.length === 0) {
      this.notificationService.warning('No hay datos', 'No hay funcionarios para exportar');
      return;
    }

    // Preparar los datos para Excel
    const datosExcel = funcionariosAExportar.map(func => ({
      'ID': func.id,
      'RUT': func.rut,
      'Nombre': func.nombre,
      'Primer Apellido': func.primer_apellido,
      'Segundo Apellido': func.segundo_apellido || '',
      'Email': func.email,
      'Teléfono': func.telefono || '',
      'Dirección': func.direccion,
      'Número': func.direccion_numero,
      'Comuna': func.comuna.nombre,
      'Provincia': func.comuna.provincia.nombre,
      'Región': func.comuna.provincia.region.nombre,
      'Fecha Nacimiento': func.fecha_nacimiento || '',
      'Sexo': func.sexo,
      'Nacionalidad': func.nacionalidad || '',
      'Etnia': func.etnia || '',
      'Estado Civil': func.estado_civil || ''
    }));

    // Crear libro de trabajo
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(datosExcel);
    const workbook: XLSX.WorkBook = {
      Sheets: { 'Funcionarios': worksheet },
      SheetNames: ['Funcionarios']
    };

    // Ajustar anchos de columnas
    const maxWidth = 50;
    const wscols = [
      { wch: 36 }, // ID
      { wch: 15 }, // RUT
      { wch: 20 }, // Nombre
      { wch: 20 }, // Primer Apellido
      { wch: 20 }, // Segundo Apellido
      { wch: 35 }, // Email
      { wch: 15 }, // Teléfono
      { wch: maxWidth }, // Dirección
      { wch: 10 }, // Número
      { wch: 25 }, // Comuna
      { wch: 25 }, // Provincia
      { wch: 30 }, // Región
      { wch: 18 }, // Fecha Nacimiento
      { wch: 12 }, // Sexo
      { wch: 20 }, // Nacionalidad
      { wch: 20 }, // Etnia
      { wch: 15 }, // Estado Civil
    ];
    worksheet['!cols'] = wscols;

    // Generar nombre de archivo con fecha
    const fecha = new Date().toISOString().split('T')[0];
    const filtrosActivos = this.tieneFiltrosActivos ? '_filtrado' : '';
    const nombreArchivo = `funcionarios${filtrosActivos}_${fecha}.xlsx`;

    // Descargar archivo
    XLSX.writeFile(workbook, nombreArchivo);
  }

  eliminarFuncionario(id: string, nombre: string, apellido: string): void {
    if (!this.puedeEliminar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para eliminar funcionarios');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar al funcionario "${nombre} ${apellido}"?`)) {
      this.funcionarioService.eliminarFuncionario(id).subscribe({
        next: () => {
          this.notificationService.success('Funcionario eliminado', `El funcionario "${nombre} ${apellido}" ha sido eliminado correctamente`);
          this.cargarFuncionarios();
        },
        error: () => {
          // El error interceptor ya muestra la notificación
        }
      });
    }
  }
}
