import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { GoogleMapsModule } from '@angular/google-maps';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { GrupoService } from '../../../core/services/grupo.service';
import { NivelService } from '../../../core/services/nivel.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Establecimiento } from '../../../core/models/establecimiento.model';
import { Grupo } from '../../../core/models/grupo.model';
import { Nivel } from '../../../core/models/nivel.model';
import { AuditLog } from '../../../core/models/audit-log.model';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-detalle-establecimiento',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, NavbarComponent, GoogleMapsModule],
  templateUrl: './detalle-establecimiento.component.html',
  styleUrl: './detalle-establecimiento.component.css'
})
export class DetalleEstablecimientoComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly fb = inject(FormBuilder);
  private readonly establecimientoService = inject(EstablecimientoService);
  private readonly grupoService = inject(GrupoService);
  private readonly nivelService = inject(NivelService);
  private readonly authService = inject(AuthService);

  establecimiento = signal<Establecimiento | null>(null);
  grupos = signal<Grupo[]>([]);
  niveles = signal<Nivel[]>([]);
  historial = signal<AuditLog[]>([]);
  historialGrupos = signal<AuditLog[]>([]);
  loading = signal(true);
  loadingGrupos = signal(false);
  loadingHistorial = signal(false);
  loadingHistorialGrupos = signal(false);
  error = signal('');
  codigo = '';

  puedeEditar = signal(false);
  puedeGestionarGrupos = signal(false);
  puedeVerGrupos = signal(false);
  puedeVerFuncionarios = signal(false);
  puedeVerDocumentos = signal(false);

  // Sistema de tabs
  tabActual = signal<string>('informacion-general');

  // Configuración del mapa
  apiLoaded = signal(false);
  mapCenter = signal<google.maps.LatLngLiteral>({ lat: -33.4489, lng: -70.6693 }); // Santiago por defecto
  mapZoom = signal(15);
  mapOptions: google.maps.MapOptions = {
    disableDefaultUI: false,
    zoomControl: true,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: true,
    mapId: 'DEMO_MAP_ID' // Requerido para AdvancedMarkerElement
  };
  markerPosition = signal<google.maps.LatLngLiteral | null>(null);

  // Modal de agregar grupo
  mostrarModalGrupo = signal(false);
  formularioGrupo!: FormGroup;
  guardandoGrupo = signal(false);

  ngOnInit(): void {
    this.codigo = this.route.snapshot.paramMap.get('codigo') || '';
    this.verificarPermisos();
    this.inicializarFormularioGrupo();
    this.cargarEstablecimiento();
    this.cargarGrupos();
    this.cargarNiveles();
    this.cargarHistorial();
    this.cargarHistorialGrupos();
    this.cargarGoogleMapsApi();
  }

  private cargarGoogleMapsApi(): void {
    if (!environment.googleMapsApiKey) {
      console.warn('No se ha configurado la API key de Google Maps');
      return;
    }

    // Verificar si ya está cargada
    if (typeof google !== 'undefined' && google.maps) {
      this.apiLoaded.set(true);
      return;
    }

    // Crear script tag dinámicamente para evitar problemas con interceptores
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${environment.googleMapsApiKey}&loading=async&libraries=marker`;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      this.apiLoaded.set(true);
    };

    script.onerror = () => {
      console.error('Error al cargar Google Maps API');
    };

    document.head.appendChild(script);
  }

  private verificarPermisos(): void {
    this.puedeEditar.set(
      this.authService.hasAnyPermission(['establecimiento:editar', 'establecimiento:gestionar'])
    );
    this.puedeGestionarGrupos.set(
      this.authService.hasAnyPermission(['grupo:crear', 'grupo:gestionar', 'establecimiento:gestionar'])
    );
    this.puedeVerGrupos.set(
      this.authService.hasAnyPermission(['grupo:leer', 'grupo:crear', 'grupo:editar', 'grupo:gestionar', 'establecimiento:gestionar'])
    );
    this.puedeVerFuncionarios.set(
      this.authService.hasAnyPermission(['funcionario:leer', 'funcionario:crear', 'funcionario:editar', 'funcionario:gestionar', 'establecimiento:gestionar'])
    );
    this.puedeVerDocumentos.set(
      this.authService.hasAnyPermission(['documento:leer', 'documento:crear', 'documento:editar', 'documento:gestionar', 'establecimiento:gestionar'])
    );
  }

  private inicializarFormularioGrupo(): void {
    this.formularioGrupo = this.fb.group({
      correl_grupo: ['', [Validators.required, Validators.min(1)]],
      nivel_id: ['', [Validators.required]],
      capacidad_atencion: ['', [Validators.required, Validators.min(0)]],
      capacidad_fisica: ['', [Validators.required, Validators.min(0)]]
    });
  }

  private cargarEstablecimiento(): void {
    this.loading.set(true);
    this.error.set('');

    this.establecimientoService.getEstablecimiento(this.codigo).subscribe({
      next: (data) => {
        this.establecimiento.set(data);

        // Configurar mapa si hay coordenadas
        if (data.latitud && data.longitud) {
          const coords = {
            lat: typeof data.latitud === 'string' ? parseFloat(data.latitud) : data.latitud,
            lng: typeof data.longitud === 'string' ? parseFloat(data.longitud) : data.longitud
          };
          this.mapCenter.set(coords);
          this.markerPosition.set(coords);
        }

        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar el establecimiento');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  volver(): void {
    this.location.back();
  }

  cambiarTab(tab: string): void {
    // Si es una tab de navegación externa, redirigir
    if (tab === 'grupos') {
      this.router.navigate(['/establecimientos', this.codigo, 'grupos']);
      return;
    }
    if (tab === 'funcionarios') {
      this.router.navigate(['/establecimientos', this.codigo, 'funcionarios']);
      return;
    }
    if (tab === 'documentos') {
      this.router.navigate(['/establecimientos', this.codigo, 'documentos']);
      return;
    }
    // Para tabs internas, simplemente cambiar la tab activa
    this.tabActual.set(tab);
  }

  private cargarGrupos(): void {
    this.loadingGrupos.set(true);
    this.grupoService.getGruposPorEstablecimiento(this.codigo).subscribe({
      next: (data) => {
        this.grupos.set(data);
        this.loadingGrupos.set(false);
      },
      error: (err) => {
        console.error('Error al cargar grupos:', err);
        this.loadingGrupos.set(false);
      }
    });
  }

  private cargarNiveles(): void {
    this.nivelService.getNiveles().subscribe({
      next: (data) => {
        this.niveles.set(data);
      },
      error: (err) => {
        console.error('Error al cargar niveles:', err);
      }
    });
  }

  private cargarHistorial(): void {
    this.loadingHistorial.set(true);
    this.establecimientoService.getHistorial(this.codigo).subscribe({
      next: (data) => {
        this.historial.set(data);
        this.loadingHistorial.set(false);
      },
      error: (err) => {
        console.error('Error al cargar historial:', err);
        this.loadingHistorial.set(false);
      }
    });
  }

  private cargarHistorialGrupos(): void {
    this.loadingHistorialGrupos.set(true);
    this.grupoService.getHistorialGruposPorEstablecimiento(this.codigo).subscribe({
      next: (data) => {
        this.historialGrupos.set(data);
        this.loadingHistorialGrupos.set(false);
      },
      error: (err) => {
        console.error('Error al cargar historial de grupos:', err);
        this.loadingHistorialGrupos.set(false);
      }
    });
  }

  abrirModalGrupo(): void {
    this.formularioGrupo.reset();
    this.mostrarModalGrupo.set(true);
  }

  cerrarModalGrupo(): void {
    this.mostrarModalGrupo.set(false);
    this.formularioGrupo.reset();
  }

  guardarGrupo(): void {
    if (this.formularioGrupo.invalid) {
      this.formularioGrupo.markAllAsTouched();
      return;
    }

    this.guardandoGrupo.set(true);
    const formValue = this.formularioGrupo.value;

    const data = {
      correl_grupo: Number(formValue.correl_grupo),
      nivel_id: Number(formValue.nivel_id),
      establecimiento_codigo: this.codigo,
      capacidad_atencion: Number(formValue.capacidad_atencion),
      capacidad_fisica: Number(formValue.capacidad_fisica)
    };

    this.grupoService.crearGrupo(data).subscribe({
      next: () => {
        this.guardandoGrupo.set(false);
        this.cerrarModalGrupo();
        this.cargarGrupos();
      },
      error: (err) => {
        console.error('Error al crear grupo:', err);
        alert('Error al crear el grupo. Por favor, intenta nuevamente.');
        this.guardandoGrupo.set(false);
      }
    });
  }

  eliminarGrupo(id: number, correlativo: number): void {
    if (!confirm(`¿Estás seguro de eliminar el grupo ${correlativo}?`)) {
      return;
    }

    this.grupoService.eliminarGrupo(id).subscribe({
      next: () => {
        this.cargarGrupos();
      },
      error: (err) => {
        console.error('Error al eliminar grupo:', err);
        alert('Error al eliminar el grupo');
      }
    });
  }

  /**
   * Formatea una fecha ISO 8601 a formato chileno (dd-mm-yyyy)
   */
  formatearFecha(fecha: string): string {
    if (!fecha) return 'N/A';

    // Extraer solo la fecha (YYYY-MM-DD) del string
    const soloFecha = fecha.split('T')[0].split(' ')[0];
    const [year, month, day] = soloFecha.split('-');

    // Retornar en formato chileno dd-mm-yyyy
    return `${day}-${month}-${year}`;
  }

  formatearDependencia(dependencia: string): string {
    if (dependencia === 'OtrosPublicos') {
      return 'Otros Publicos';
    }
    return dependencia;
  }

  /**
   * Formatea el timestamp del historial a un formato legible
   */
  formatearFechaHistorial(timestamp: string): string {
    if (!timestamp) return 'N/A';
    const fecha = new Date(timestamp);
    return fecha.toLocaleString('es-CL', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  /**
   * Obtiene la etiqueta legible de la acción
   */
  obtenerEtiquetaAccion(accion: string): string {
    const etiquetas: { [key: string]: string } = {
      'CREATE': 'Creación',
      'UPDATE': 'Actualización',
      'DELETE': 'Eliminación'
    };
    return etiquetas[accion] || accion;
  }

  /**
   * Obtiene la clase de color según la acción
   */
  obtenerClaseAccion(accion: string): string {
    const clases: { [key: string]: string } = {
      'CREATE': 'bg-green-100 text-green-800',
      'UPDATE': 'bg-blue-100 text-blue-800',
      'DELETE': 'bg-red-100 text-red-800'
    };
    return clases[accion] || 'bg-gray-100 text-gray-800';
  }

  /**
   * Obtiene solo los campos que cambiaron entre el estado anterior y nuevo
   */
  obtenerCambios(anterior: any, nuevo: any): { campo: string; valorAnterior: any; valorNuevo: any }[] {
    if (!anterior || !nuevo) return [];

    const cambios: { campo: string; valorAnterior: any; valorNuevo: any }[] = [];
    const todasLasClaves = new Set([...Object.keys(anterior), ...Object.keys(nuevo)]);

    todasLasClaves.forEach(campo => {
      const valorAnterior = anterior[campo];
      const valorNuevo = nuevo[campo];

      // Comparar valores (stringify para objetos/arrays)
      const anteriorStr = JSON.stringify(valorAnterior);
      const nuevoStr = JSON.stringify(valorNuevo);

      if (anteriorStr !== nuevoStr) {
        cambios.push({
          campo: this.formatearNombreCampo(campo),
          valorAnterior: this.formatearValor(valorAnterior),
          valorNuevo: this.formatearValor(valorNuevo)
        });
      }
    });

    return cambios;
  }

  /**
   * Formatea el nombre del campo para mostrarlo de forma legible
   */
  private formatearNombreCampo(campo: string): string {
    const nombres: { [key: string]: string } = {
      'codigo': 'Código',
      'rbd': 'RBD',
      'nombre': 'Nombre',
      'estado': 'Estado',
      'programa': 'Programa',
      'modalidad': 'Modalidad',
      'dependencia': 'Dependencia',
      'jornada': 'Jornada',
      'direccion': 'Dirección',
      'telefono': 'Teléfono',
      'email': 'Email',
      'latitud': 'Latitud',
      'longitud': 'Longitud',
      'fecha_incorporacion': 'Fecha Incorporación',
      'fecha_retiro': 'Fecha Retiro',
      'fecha_reapertura': 'Fecha Reapertura',
      'fecha_creacion': 'Fecha Creación',
      'updated_at': 'Última Actualización',
      'entidad_regional_id': 'Entidad Regional',
      'comuna_id': 'Comuna',
      'correl_grupo': 'Correlativo Grupo',
      'nivel_id': 'Nivel',
      'establecimiento_codigo': 'Código Establecimiento',
      'capacidad_atencion': 'Capacidad Atención',
      'capacidad_fisica': 'Capacidad Física'
    };
    return nombres[campo] || campo.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }

  /**
   * Formatea el valor para mostrarlo de forma legible
   */
  private formatearValor(valor: any): string {
    if (valor === null || valor === undefined) {
      return 'N/A';
    }
    if (typeof valor === 'boolean') {
      return valor ? 'Sí' : 'No';
    }
    if (typeof valor === 'object') {
      return JSON.stringify(valor);
    }
    return String(valor);
  }
}
