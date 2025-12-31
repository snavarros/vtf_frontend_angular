import { CommonModule, Location } from "@angular/common";
import { Component, inject, OnInit, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { NavbarComponent } from "../../../core/components/navbar/navbar.component";
import { ReconocimientoOficialService } from "../../../core/services/reconocimiento-oficial.service";
import { DocumentoService } from "../../../core/services/documento.service";
import { AuthService } from "../../../core/services/auth.service";
import { NotificationService } from "../../../core/services/notification.service";
import { ReconocimientoOficial } from "../../../core/models/reconocimiento-oficial.model";
import { ReconocimientoOficialDocumentacion } from "../../../core/models/reconocimiento-oficial-documentacion.model";

@Component({
    selector: 'app-documentos-reconocimiento-oficial',
    standalone: true,
    imports: [CommonModule, NavbarComponent],
    templateUrl: './documentos-reconocimiento-oficial.component.html'
})
export class DocumentosReconocimientoOficialComponent implements OnInit {
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly location = inject(Location);
    private readonly reconocimientoService = inject(ReconocimientoOficialService);
    readonly documentoService = inject(DocumentoService);
    private readonly authService = inject(AuthService);
    private readonly notificationService = inject(NotificationService);

    reconocimiento = signal<ReconocimientoOficial | null>(null);
    documentos = signal<ReconocimientoOficialDocumentacion[]>([]);
    documentosFiltrados = signal<ReconocimientoOficialDocumentacion[]>([]);
    loading = signal(true);
    loadingDocumentos = signal(false);
    error = signal('');
    id = '';

    puedeGestionarDocumentos = signal(false);

    ngOnInit(): void {
        this.id = this.route.snapshot.paramMap.get('id') || '';
        this.verificarPermisos();
        this.cargarReconocimiento();
        this.cargarDocumentos();
    }

    private verificarPermisos(): void {
        this.puedeGestionarDocumentos.set(
            this.authService.hasAnyPermission(['documentacion:crear', 'documentacion:gestionar'])
        );
    }

    private cargarReconocimiento(): void {
        this.loading.set(true);
        this.error.set('');

        this.reconocimientoService.getReconocimientoPorId(this.id).subscribe({
            next: (data) => {
                this.reconocimiento.set(data);
                this.loading.set(false);
            },
            error: () => {
                this.error.set('Error al cargar el reconocimiento oficial');
                this.loading.set(false);
            }
        })
    }

    private cargarDocumentos(): void {
        this.loadingDocumentos.set(true);
        this.documentoService.getDocumentosDeReconocimientoOficial(this.id).subscribe({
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
        // Documentos públicos: accesible por todos
        if (documento.visibilidad === 'Publico') {
            return true;
        }

        // Documentos privados: solo el propietario
        if (documento.visibilidad === 'Privado') {
            return documento.usuario_id === usuarioId;
        }

        // Documentos restringidos: propietario o usuarios con acceso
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
        this.router.navigate(['/reconocimiento-oficial', this.id, 'agregar-documento']);
    }

    descargarDocumento(documento: ReconocimientoOficialDocumentacion): void {
        this.documentoService.descargarDocumento(documento.documentacion);
    }

    visualizarDocumento(documento: ReconocimientoOficialDocumentacion): void {
        this.documentoService.visualizarDocumento(documento.documentacion);
    }

    eliminarDocumento(documento: ReconocimientoOficialDocumentacion): void {
        if (!confirm(`¿Estás seguro de eliminar el documento "${documento.documentacion.nombre}"?`)) {
            return;
        }

        this.documentoService.desasociarDocumentoDeReconocimientoOficial(this.id, documento.documentacion.id).subscribe({
            next: () => {
                this.notificationService.success('Documento eliminado', `El documento "${documento.documentacion.nombre}" ha sido eliminado correctamente`);
                this.cargarDocumentos();
            },
            error: () => {
                // El error interceptor ya muestra la notificación
            }
        });
    }

    getIconoDocumento(documento: ReconocimientoOficialDocumentacion): string {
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
