import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Establecimiento } from '../../../core/models/establecimiento.model';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-lista-establecimientos',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent, FormsModule],
  templateUrl: './lista-establecimientos.component.html',
  styleUrl: './lista-establecimientos.component.css'
})
export class ListaEstablecimientosComponent implements OnInit {
  private readonly establecimientoService = inject(EstablecimientoService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  // Datos de la página actual
  establecimientos = signal<Establecimiento[]>([]);
  loading = signal(true);
  error = signal('');

  // Filtros
  filtroEstado = signal<string>('Activo');

  // Opciones de filtros
  opcionesEstado = ['Activo', 'Inactivo', 'Suspendido', 'Cerrado'];
  opcionesLimit = [15, 25, 50, 100];

  // Paginación
  currentPage = signal<number>(1);
  limit = signal<number>(15);
  total = signal<number>(0);

  // Computed: Total de páginas
  totalPages = computed(() => Math.ceil(this.total() / this.limit()));

  // Computed: Información de registros mostrados
  registrosInfo = computed(() => {
    const inicio = (this.currentPage() - 1) * this.limit() + 1;
    const fin = Math.min(this.currentPage() * this.limit(), this.total());
    return { inicio, fin, total: this.total() };
  });

  // Permisos del usuario
  puedeCrear = signal(false);
  puedeEditar = signal(false);
  puedeEliminar = signal(false);

  ngOnInit(): void {
    this.verificarPermisos();
    this.cargarEstablecimientos();
  }

  private verificarPermisos(): void {
    this.puedeCrear.set(
      this.authService.hasAnyPermission(['establecimiento:crear', 'establecimiento:gestionar'])
    );
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['establecimiento:editar', 'establecimiento:gestionar'])
    );
    this.puedeEliminar.set(
      this.authService.hasAnyPermission(['establecimiento:eliminar', 'establecimiento:gestionar'])
    );
  }

  private cargarEstablecimientos(): void {
    this.loading.set(true);
    this.error.set('');

    const filtros: any = {
      page: this.currentPage(),
      limit: this.limit()
    };

    if (this.filtroEstado()) {
      filtros.estado = this.filtroEstado();
    }

    this.establecimientoService.getEstablecimientos(filtros).subscribe({
      next: (response) => {
        this.establecimientos.set(response.data);
        this.total.set(response.total);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar los establecimientos');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  // Métodos para filtros
  onFiltroEstadoChange(estado: string): void {
    this.filtroEstado.set(estado);
    this.currentPage.set(1);
    this.cargarEstablecimientos();
  }

  onLimitChange(newLimit: number): void {
    this.limit.set(newLimit);
    this.currentPage.set(1);
    this.cargarEstablecimientos();
  }

  limpiarFiltros(): void {
    this.filtroEstado.set('');
    this.currentPage.set(1);
    this.cargarEstablecimientos();
  }

  // Métodos de navegación de páginas
  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) {
      return;
    }
    this.currentPage.set(page);
    this.cargarEstablecimientos();
  }

  nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.set(this.currentPage() + 1);
      this.cargarEstablecimientos();
    }
  }

  prevPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.set(this.currentPage() - 1);
      this.cargarEstablecimientos();
    }
  }

  firstPage(): void {
    if (this.currentPage() !== 1) {
      this.currentPage.set(1);
      this.cargarEstablecimientos();
    }
  }

  lastPage(): void {
    const last = this.totalPages();
    if (this.currentPage() !== last) {
      this.currentPage.set(last);
      this.cargarEstablecimientos();
    }
  }

  changeLimit(event: Event): void {
    const newLimit = parseInt((event.target as HTMLSelectElement).value, 10);
    this.limit.set(newLimit);
    this.currentPage.set(1); // Volver a la primera página
    this.cargarEstablecimientos();
  }

  // Array de páginas para mostrar en la paginación
  getPageNumbers(): number[] {
    const total = this.totalPages();
    const current = this.currentPage();
    const pages: number[] = [];

    if (total <= 7) {
      // Mostrar todas las páginas si son 7 o menos
      for (let i = 1; i <= total; i++) {
        pages.push(i);
      }
    } else {
      // Siempre mostrar primera página
      pages.push(1);

      if (current > 3) {
        pages.push(-1); // -1 representa "..."
      }

      // Mostrar páginas alrededor de la actual
      const start = Math.max(2, current - 1);
      const end = Math.min(total - 1, current + 1);

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (current < total - 2) {
        pages.push(-1); // -1 representa "..."
      }

      // Siempre mostrar última página
      pages.push(total);
    }

    return pages;
  }

  exportarAExcel(): void {
    // Exportar la página actual de establecimientos
    const establecimientosAExportar = this.establecimientos();

    if (establecimientosAExportar.length === 0) {
      this.notificationService.warning('No hay datos', 'No hay establecimientos para exportar');
      return;
    }

    // Advertir al usuario que se exporta la página actual
    if (this.totalPages() > 1) {
      const confirmar = confirm(`Se exportará la página actual (${this.registrosInfo().inicio} - ${this.registrosInfo().fin} de ${this.total()}). ¿Desea continuar?`);
      if (!confirmar) return;
    }

    // Preparar los datos para Excel
    const datosExcel = establecimientosAExportar.map(est => ({
      'Código': est.codigo,
      'RBD': est.rbd || '',
      'Nombre': est.nombre,
      'Dirección': est.direccion || '',
      'Número': est.direccion_numero || '',
      'Latitud': est.latitud || '',
      'Longitud': est.longitud || '',
      'Ruralidad': est.ruralidad,
      'Zona Extrema': est.zona_extrema ? 'Sí' : 'No',
      'Estado': est.estado,
      'Fecha Creación': est.fecha_creacion,
      'Fecha Apertura': est.fecha_apertura,
      'Teléfono': est.telefono || '',
      'Email': est.email || '',
      'Modalidad': est.modalidad.nombre,
      'Programa': est.modalidad.programa.nombre,
      'Comuna': est.comuna.nombre,
      'Provincia': est.comuna.provincia.nombre,
      'Región': est.comuna.provincia.region.nombre,
      'Código Región': est.comuna.provincia.region.codigo,
      'Dependencia': this.formatearDependencia(est.dependencia),
      'Jornada': est.jornada,
      'Administración': est.administracion,
      'Financiamiento': est.financiamiento,
      'Capacidad Atención': est.capacidad_atencion,
      'Capacidad Física': est.capacidad_fisica
    }));

    // Crear libro de trabajo
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(datosExcel);
    const workbook: XLSX.WorkBook = {
      Sheets: { 'Establecimientos': worksheet },
      SheetNames: ['Establecimientos']
    };

    // Ajustar anchos de columnas
    const maxWidth = 50;
    const wscols = [
      { wch: 12 }, // Código
      { wch: 12 }, // RBD
      { wch: maxWidth }, // Nombre
      { wch: maxWidth }, // Dirección
      { wch: 10 }, // Número
      { wch: 12 }, // Latitud
      { wch: 12 }, // Longitud
      { wch: 12 }, // Ruralidad
      { wch: 12 }, // Zona Extrema
      { wch: 12 }, // Estado
      { wch: 18 }, // Fecha Creación
      { wch: 18 }, // Fecha Apertura
      { wch: 15 }, // Teléfono
      { wch: 30 }, // Email
      { wch: 30 }, // Modalidad
      { wch: 30 }, // Programa
      { wch: 25 }, // Comuna
      { wch: 25 }, // Provincia
      { wch: 30 }, // Región
      { wch: 12 }, // Código Región
      { wch: 15 }, // Dependencia
      { wch: 15 }, // Jornada
      { wch: 15 }, // Administración
      { wch: 15 }, // Financiamiento
      { wch: 15 }, // Capacidad Atención
      { wch: 15 }, // Capacidad Física
    ];
    worksheet['!cols'] = wscols;

    // Generar nombre de archivo con fecha
    const fecha = new Date().toISOString().split('T')[0];
    const nombreArchivo = `establecimientos_pagina${this.currentPage()}_${fecha}.xlsx`;

    // Descargar archivo
    XLSX.writeFile(workbook, nombreArchivo);
  }

  formatearDependencia(dependencia: string): string {
    if (dependencia === 'OtrosPublicos') {
      return 'Otros Publicos';
    }
    return dependencia;
  }

  eliminarEstablecimiento(codigo: string, nombre: string): void {
    if (!this.puedeEliminar()) {
      this.notificationService.warning('Permisos insuficientes', 'No tienes permisos para eliminar establecimientos');
      return;
    }

    if (confirm(`¿Estás seguro de eliminar el establecimiento "${nombre}"?`)) {
      this.establecimientoService.eliminarEstablecimiento(codigo).subscribe({
        next: () => {
          this.notificationService.success('Establecimiento eliminado', `El establecimiento "${nombre}" ha sido eliminado correctamente`);
          this.cargarEstablecimientos();
        },
        error: (err) => {
          // El error interceptor ya muestra la notificación
          console.error('Error:', err);
        }
      });
    }
  }
}
