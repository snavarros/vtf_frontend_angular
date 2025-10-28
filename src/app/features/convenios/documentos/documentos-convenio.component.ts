import { CommonModule, Location } from "@angular/common";
import { Component, inject, OnInit, signal } from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { NavbarComponent } from "../../../core/components/navbar/navbar.component";
import { ConvenioService } from "../../../core/services/convenio.service";
import { DocumentoService } from "../../../core/services/documento.service";
import { AuthService } from "../../../core/services/auth.service";
import { Convenio } from "../../../core/models/convenio.model";
import { ConvenioDocumentacion } from "../../../core/models/convenio-documentacion.model";

@Component({
    selector: 'app-documentos-convenio',
    standalone: true,
    imports: [CommonModule, RouterLink, NavbarComponent],
    templateUrl: './documentos-convenio.component.html'
})
export class DocumentosConvenioComponent implements OnInit {
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly location = inject(Location);
    private readonly convenioService = inject(ConvenioService);
    readonly documentoService = inject(DocumentoService);
    private readonly authService = inject(AuthService);

    convenio = signal<Convenio | null>(null);
    documentos = signal<ConvenioDocumentacion[]>([]);
    loading = signal(true);
    loadingDocumentos = signal(false);
    error = signal('');
    id = '';

    puedeGestionarDocumentos = signal(false);

    ngOnInit(): void {
        this.id = this.route.snapshot.paramMap.get('id') || '0';
        this.verificarPermisos();
        this.cargarConvenio();
        this.cargarDocumentos();
    }

    private verificarPermisos(): void {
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
                this.cargarDocumentos();
            },
            error: (err) => {
                console.error('Error al eliminar documento:', err);
                alert('Error al eliminar el documento');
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

    volver(): void {
        this.location.back();
    }
}
