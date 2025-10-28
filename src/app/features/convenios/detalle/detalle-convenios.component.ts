import { CommonModule, Location } from "@angular/common";
import { Component, inject, OnInit, signal } from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { NavbarComponent } from "../../../core/components/navbar/navbar.component";
import { ConvenioService } from "../../../core/services/convenio.service";
import { DocumentoService } from "../../../core/services/documento.service";
import { AuthService } from "../../../core/services/auth.service";
import { NotificationService } from "../../../core/services/notification.service";
import { Convenio } from "../../../core/models/convenio.model";
import { ConvenioDocumentacion } from "../../../core/models/convenio-documentacion.model";
import { Documento } from "../../../core/models/documento.model";

@Component({
    selector: 'app-detalle-convenio',
    standalone: true,
    imports: [CommonModule, RouterLink, NavbarComponent],
    templateUrl: './detalle-convenios.component.html'
})
export class DetalleConvenioComponent implements OnInit {
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly location = inject(Location);
    private readonly convenioService = inject(ConvenioService);
    readonly documentoService = inject(DocumentoService);
    private readonly authService = inject(AuthService);
    private readonly notificationService = inject(NotificationService);

    convenio = signal<Convenio | null>(null);
    documentos = signal<ConvenioDocumentacion[]>([]);
    loading = signal(true);
    loadingDocumentos = signal(false);
    error = signal('');
    id = '';

    puedeEditar = signal(false);
    puedeGestionarDocumentos = signal(false);

    // Sistema de tabs
    tabActual = signal<string>('informacion-basica');

    ngOnInit(): void {
        this.id = this.route.snapshot.paramMap.get('id') || '0';
        this.verificarPermisos();
        this.cargarConvenio();
        this.cargarDocumentos();
    }

    private verificarPermisos(): void {
        this.puedeEditar.set(
            this.authService.hasAnyPermission(['convenio:editar', 'convenio:gestionar'])
        );
        this.puedeGestionarDocumentos.set(
            this.authService.hasAnyPermission(['documentacion:crear', 'documentacion:gestionar'])
        );
    }

    private cargarConvenio(): void {
        this.loading.set(true);
        this.error.set('');

        this.convenioService.getConvenio(this.id).subscribe({
            next: (data) => {
                this.convenio.set(data);
                this.loading.set(false);
            },
            error: () => {
                this.error.set('Error al cargar el convenio');
                this.loading.set(false);
            }
        })
    }

    private cargarDocumentos(): void {
        this.loadingDocumentos.set(true);
        this.documentoService.getDocumentosDeConvenio(this.id).subscribe({
            next: (data) => {
                this.documentos.set(data);
                this.loadingDocumentos.set(false);
            },
            error: () => {
                this.loadingDocumentos.set(false);
            }
        });
    }

    navegarAAgregarDocumento(): void {
        this.router.navigate(['/convenios', this.id, 'agregar-documento']);
    }

    descargarDocumento(documento: ConvenioDocumentacion): void {
        this.documentoService.descargarDocumento(documento.documentacion);
    }

    visualizarDocumento(documento: ConvenioDocumentacion): void {
        this.documentoService.visualizarDocumento(documento.documentacion);
    }

    eliminarDocumento(documento: ConvenioDocumentacion): void {
        if (!confirm(`¿Estás seguro de eliminar el documento "${documento.documentacion.nombre}"?`)) {
            return;
        }

        this.documentoService.desasociarDocumentoDeConvenio(this.id, documento.documentacion.id).subscribe({
            next: () => {
                this.notificationService.success('Documento eliminado', `El documento "${documento.documentacion.nombre}" ha sido eliminado correctamente`);
                this.cargarDocumentos();
            },
            error: () => {
                // El error interceptor ya muestra la notificación
            }
        });
    }

    getIconoDocumento(documento: ConvenioDocumentacion): string {
        return this.documentoService.getIconoPorTipo(documento.documentacion.nombre);
    }

    formatearFecha(fecha: string): string {
        if (!fecha) return 'N/A';

        // Extraer solo la fecha (YYYY-MM-DD) del string
        const soloFecha = fecha.split('T')[0].split(' ')[0];
        const [year, month, day] = soloFecha.split('-');

        // Retornar en formato chileno dd-mm-yyyy
        return `${day}-${month}-${year}`;
    }

    formatearTamano(_ruta: string): string {
        // Esta es una estimación simple, idealmente el backend debería proporcionar el tamaño
        return 'N/A';
    }

    getEstadoConvenio(): { texto: string, clase: string } {
        const convenio = this.convenio();
        if (!convenio) return { texto: 'N/A', clase: '' };

        const ahora = new Date();
        const fechaInicio = new Date(convenio.fecha_inicio);
        const fechaTermino = convenio.fecha_termino ? new Date(convenio.fecha_termino) : null;

        if (!convenio.activo) {
            return {
                texto: 'Inactivo',
                clase: 'inline-flex px-3 py-1 text-sm font-semibold rounded-full bg-gray-100 text-gray-800'
            };
        }

        if (ahora < fechaInicio) {
            return {
                texto: 'Pendiente',
                clase: 'inline-flex px-3 py-1 text-sm font-semibold rounded-full bg-yellow-100 text-yellow-800'
            };
        }

        if (fechaTermino && ahora > fechaTermino) {
            return {
                texto: 'Vencido',
                clase: 'inline-flex px-3 py-1 text-sm font-semibold rounded-full bg-red-100 text-red-800'
            };
        }

        return {
            texto: 'Vigente',
            clase: 'inline-flex px-3 py-1 text-sm font-semibold rounded-full bg-green-100 text-green-800'
        };
    }

    volver(): void {
        this.location.back();
    }

    cambiarTab(tab: string): void {
        // Si es una tab de navegación a documentos, redirigir
        if (tab === 'documentos') {
            this.router.navigate(['/convenios', this.id, 'documentos']);
            return;
        }
        // Para tabs normales, simplemente cambiar la tab activa
        this.tabActual.set(tab);
    }
}