import { CommonModule } from "@angular/common";
import { Component, inject, OnInit, signal } from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { NavbarComponent } from "../../../core/components/navbar/navbar.component";
import { ConvenioService } from "../../../core/services/convenio.service";
import { DocumentoService } from "../../../core/services/documento.service";
import { AuthService } from "../../../core/services/auth.service";
import { Convenio } from "../../../core/models/convenio.model";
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
    private readonly convenioService = inject(ConvenioService);
    readonly documentoService = inject(DocumentoService);
    private readonly authService = inject(AuthService);

    convenio = signal<Convenio | null>(null);
    documentos = signal<Documento[]>([]);
    loading = signal(true);
    loadingDocumentos = signal(false);
    error = signal('');
    id = '';

    puedeEditar = signal(false);
    puedeGestionarDocumentos = signal(false);

    // Modal de subir documento
    mostrarModalDocumento = signal(false);
    archivoSeleccionado: File | null = null;
    subiendoDocumento = signal(false);
    tipoDocumento = signal('');
    descripcionDocumento = signal('');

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
            error: (err) => {
                this.error.set('Error al cargar el convenio');
                this.loading.set(false);
                console.error('Error', err);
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
            error: (err) => {
                console.error('Error al cargar documentos:', err);
                this.loadingDocumentos.set(false);
            }
        });
    }

    abrirModalDocumento(): void {
        this.mostrarModalDocumento.set(true);
        this.tipoDocumento.set('');
        this.descripcionDocumento.set('');
        this.archivoSeleccionado = null;
    }

    cerrarModalDocumento(): void {
        this.mostrarModalDocumento.set(false);
        this.tipoDocumento.set('');
        this.descripcionDocumento.set('');
        this.archivoSeleccionado = null;
    }

    onArchivoSeleccionado(event: any): void {
        const file = event.target.files[0];
        if (file) {
            this.archivoSeleccionado = file;
        }
    }

    subirDocumento(): void {
        if (!this.archivoSeleccionado || !this.tipoDocumento()) {
            alert('Por favor, selecciona un archivo y especifica el tipo');
            return;
        }

        this.subiendoDocumento.set(true);

        const formData = new FormData();
        formData.append('archivo', this.archivoSeleccionado);
        formData.append('tipo', this.tipoDocumento());
        if (this.descripcionDocumento()) {
            formData.append('descripcion', this.descripcionDocumento());
        }
        formData.append('visibilidad', 'Privado');
        formData.append('tipo_almacenamiento', 'DiscoDuro');

        this.documentoService.subirArchivo(formData).subscribe({
            next: (documento) => {
                // Asociar el documento al convenio
                this.documentoService.asociarDocumentoAConvenio(this.id, documento.id).subscribe({
                    next: () => {
                        this.subiendoDocumento.set(false);
                        this.cerrarModalDocumento();
                        this.cargarDocumentos();
                    },
                    error: (err) => {
                        console.error('Error al asociar documento:', err);
                        alert('Error al asociar el documento al convenio');
                        this.subiendoDocumento.set(false);
                    }
                });
            },
            error: (err) => {
                console.error('Error al subir documento:', err);
                alert('Error al subir el documento');
                this.subiendoDocumento.set(false);
            }
        });
    }

    descargarDocumento(documento: Documento): void {
        this.documentoService.descargarDocumento(documento);
    }

    eliminarDocumento(documento: Documento): void {
        if (!confirm(`¿Estás seguro de eliminar el documento "${documento.nombre}"?`)) {
            return;
        }

        this.documentoService.desasociarDocumentoDeConvenio(this.id, documento.id).subscribe({
            next: () => {
                this.cargarDocumentos();
            },
            error: (err) => {
                console.error('Error al eliminar documento:', err);
                alert('Error al eliminar el documento');
            }
        });
    }

    getIconoDocumento(documento: Documento): string {
        return this.documentoService.getIconoPorTipo(documento.nombre);
    }

    formatearFecha(fecha: string): string {
        if (!fecha) return 'N/A';
        const date = new Date(fecha);
        return date.toLocaleDateString('es-CL');
    }

    formatearTamano(_ruta: string): string {
        // Esta es una estimación simple, idealmente el backend debería proporcionar el tamaño
        return 'N/A';
    }

    volver(): void {
        this.router.navigate(['/convenios']);
    }
}