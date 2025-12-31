import { CommonModule, Location } from "@angular/common";
import { Component, inject, OnInit, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { NavbarComponent } from "../../../core/components/navbar/navbar.component";
import { FormacionInicialService } from "../../../core/services/formacion-inicial.service";
import { DocumentoService } from "../../../core/services/documento.service";
import { AuthService } from "../../../core/services/auth.service";
import { NotificationService } from "../../../core/services/notification.service";
import { FormacionInicial } from "../../../core/models/formacion-inicial.model";
import { FormacionInicialDocumentacion } from "../../../core/models/formacion-inicial-documentacion.model";

@Component({
    selector: 'app-documentos-formacion-inicial',
    standalone: true,
    imports: [CommonModule, NavbarComponent],
    templateUrl: './documentos-formacion-inicial.component.html'
})
export class DocumentosFormacionInicialComponent implements OnInit {
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly location = inject(Location);
    private readonly formacionInicialService = inject(FormacionInicialService);
    readonly documentoService = inject(DocumentoService);
    private readonly authService = inject(AuthService);
    private readonly notificationService = inject(NotificationService);

    formacionInicial = signal<FormacionInicial | null>(null);
    documentos = signal<FormacionInicialDocumentacion[]>([]);
    documentosFiltrados = signal<FormacionInicialDocumentacion[]>([]);
    loading = signal(true);
    loadingDocumentos = signal(false);
    error = signal('');
    id = '';

    puedeGestionarDocumentos = signal(false);

    ngOnInit(): void {
        this.id = this.route.snapshot.paramMap.get('id') || '0';
        this.verificarPermisos();
        this.cargarFormacionInicial();
        this.cargarDocumentos();
    }

    private verificarPermisos(): void {
        this.puedeGestionarDocumentos.set(
            this.authService.hasAnyPermission(['documentacion:crear', 'documentacion:gestionar'])
        );
    }

    private cargarFormacionInicial(): void {
        this.loading.set(true);
        this.error.set('');

        this.formacionInicialService.getFormacionInicialPorId(this.id).subscribe({
            next: (data) => {
                this.formacionInicial.set(data);
                this.loading.set(false);
            },
            error: () => {
                this.error.set('Error al cargar la formación inicial');
                this.loading.set(false);
            }
        })
    }

    private cargarDocumentos(): void {
        this.loadingDocumentos.set(true);
        this.documentoService.getDocumentosDeFormacionInicial(this.id).subscribe({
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
        this.router.navigate(['/formacion-inicial', this.id, 'agregar-documento']);
    }

    descargarDocumento(documento: FormacionInicialDocumentacion): void {
        this.documentoService.descargarDocumento(documento.documentacion);
    }

    visualizarDocumento(documento: FormacionInicialDocumentacion): void {
        this.documentoService.visualizarDocumento(documento.documentacion);
    }

    eliminarDocumento(documento: FormacionInicialDocumentacion): void {
        if (!confirm(`¿Estás seguro de eliminar el documento "${documento.documentacion.nombre}"?`)) {
            return;
        }

        this.documentoService.desasociarDocumentoDeFormacionInicial(this.id, documento.documentacion.id).subscribe({
            next: () => {
                this.notificationService.success('Documento eliminado', `El documento "${documento.documentacion.nombre}" ha sido eliminado correctamente`);
                this.cargarDocumentos();
            },
            error: () => {
                // El error interceptor ya muestra la notificación
            }
        });
    }

    getIconoDocumento(documento: FormacionInicialDocumentacion): string {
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

    volver(): void {
        this.location.back();
    }
}
