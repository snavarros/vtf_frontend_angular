import { CommonModule, Location } from "@angular/common";
import { Component, inject, OnInit, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { NavbarComponent } from "../../../core/components/navbar/navbar.component";
import { EstablecimientoService } from "../../../core/services/establecimiento.service";
import { DocumentoService } from "../../../core/services/documento.service";
import { AuthService } from "../../../core/services/auth.service";
import { NotificationService } from "../../../core/services/notification.service";
import { Establecimiento } from "../../../core/models/establecimiento.model";
import { EstablecimientoDocumentacion } from "../../../core/models/establecimiento-documentacion.model";

@Component({
    selector: 'app-documentos-establecimiento',
    standalone: true,
    imports: [CommonModule, NavbarComponent],
    templateUrl: './documentos-establecimiento.component.html'
})
export class DocumentosEstablecimientoComponent implements OnInit {
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly location = inject(Location);
    private readonly establecimientoService = inject(EstablecimientoService);
    readonly documentoService = inject(DocumentoService);
    private readonly authService = inject(AuthService);
    private readonly notificationService = inject(NotificationService);

    establecimiento = signal<Establecimiento | null>(null);
    documentos = signal<EstablecimientoDocumentacion[]>([]);
    documentosFiltrados = signal<EstablecimientoDocumentacion[]>([]);
    loading = signal(true);
    loadingDocumentos = signal(false);
    error = signal('');
    codigo = '';

    puedeGestionarDocumentos = signal(false);

    ngOnInit(): void {
        this.codigo = this.route.snapshot.paramMap.get('codigo') || '';
        this.verificarPermisos();
        this.cargarEstablecimiento();
        this.cargarDocumentos();
    }

    private verificarPermisos(): void {
        this.puedeGestionarDocumentos.set(
            this.authService.hasAnyPermission(['documentacion:crear', 'documentacion:gestionar'])
        );
    }

    private cargarEstablecimiento(): void {
        this.loading.set(true);
        this.error.set('');

        this.establecimientoService.getEstablecimiento(this.codigo).subscribe({
            next: (data) => {
                this.establecimiento.set(data);
                this.loading.set(false);
            },
            error: () => {
                this.error.set('Error al cargar el establecimiento');
                this.loading.set(false);
            }
        })
    }

    private cargarDocumentos(): void {
        this.loadingDocumentos.set(true);
        this.documentoService.getDocumentosDeEstablecimiento(this.codigo).subscribe({
            next: (data) => {
                this.documentos.set(data);
                this.filtrarDocumentosSegunPermisos();
                this.loadingDocumentos.set(false);
            },
            error: () => {
                this.loadingDocumentos.set(false);
            }
        });
    }

    private filtrarDocumentosSegunPermisos(): void {
        const usuarioActual = this.authService.currentUser();
        if (!usuarioActual) {
            this.documentosFiltrados.set([]);
            return;
        }

        const usuarioId = parseInt(usuarioActual.id);

        const documentosAccesibles = this.documentos().filter(doc => {
            return this.puedeAccederAlDocumento(doc.documentacion, usuarioId);
        });

        this.documentosFiltrados.set(documentosAccesibles);
    }

    puedeAccederAlDocumento(documento: any, usuarioId: number): boolean {
        if (documento.visibilidad === 'Publico') {
            return true;
        }

        if (documento.visibilidad === 'Privado') {
            return documento.usuario_id === usuarioId;
        }

        if (documento.visibilidad === 'Restringido') {
            if (documento.usuario_id === usuarioId) {
                return true;
            }
            if (documento.usuarios_con_acceso && Array.isArray(documento.usuarios_con_acceso)) {
                return documento.usuarios_con_acceso.includes(usuarioId);
            }
            return false;
        }

        return false;
    }

    navegarAAgregarDocumento(): void {
        this.router.navigate(['/establecimientos', this.codigo, 'agregar-documento']);
    }

    descargarDocumento(documento: EstablecimientoDocumentacion): void {
        this.documentoService.descargarDocumento(documento.documentacion);
    }

    visualizarDocumento(documento: EstablecimientoDocumentacion): void {
        this.documentoService.visualizarDocumento(documento.documentacion);
    }

    eliminarDocumento(documento: EstablecimientoDocumentacion): void {
        if (!confirm(`¿Estás seguro de eliminar el documento "${documento.documentacion.nombre}"?`)) {
            return;
        }

        this.documentoService.desasociarDocumentoDeEstablecimiento(this.codigo, documento.documentacion.id).subscribe({
            next: () => {
                this.notificationService.success('Documento eliminado', `El documento "${documento.documentacion.nombre}" ha sido eliminado correctamente`);
                this.cargarDocumentos();
            },
            error: () => {
                // El error interceptor ya muestra la notificación
            }
        });
    }

    getIconoDocumento(documento: EstablecimientoDocumentacion): string {
        return this.documentoService.getIconoPorTipo(documento.documentacion.nombre);
    }

    formatearFecha(fecha: string): string {
        if (!fecha) return 'N/A';

        const soloFecha = fecha.split('T')[0].split(' ')[0];
        const [year, month, day] = soloFecha.split('-');

        return `${day}-${month}-${year}`;
    }

    volver(): void {
        this.location.back();
    }
}
