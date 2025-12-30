import { CommonModule } from "@angular/common";
import { Component, inject, OnInit, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { NavbarComponent } from "../../../core/components/navbar/navbar.component";
import { DocumentoService } from "../../../core/services/documento.service";
import { AuthService } from "../../../core/services/auth.service";
import { ConvenioService } from "../../../core/services/convenio.service";
import { Convenio } from "../../../core/models/convenio.model";

@Component({
    selector: 'app-agregar-documento-convenio',
    standalone: true,
    imports: [CommonModule, NavbarComponent],
    templateUrl: './agregar-documento-convenio.component.html'
})
export class AgregarDocumentoConvenioComponent implements OnInit {
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly documentoService = inject(DocumentoService);
    private readonly authService = inject(AuthService);
    private readonly convenioService = inject(ConvenioService);

    convenioId = '';
    convenio = signal<Convenio | null>(null);
    archivoSeleccionado: File | null = null;
    tipoDocumento = signal('');
    descripcionDocumento = signal('');
    visibilidad = signal<'Publico' | 'Privado' | 'Restringido'>('Privado');

    subiendoDocumento = signal(false);
    error = signal('');

    ngOnInit(): void {
        this.convenioId = this.route.snapshot.paramMap.get('id') || '';

        // Verificar permisos
        if (!this.authService.hasAnyPermission(['documentacion:crear', 'documentacion:gestionar'])) {
            this.router.navigate(['/convenios', this.convenioId]);
        }

        // Cargar el convenio para obtener los metadatos
        this.convenioService.getConvenio(this.convenioId).subscribe({
            next: (convenio) => {
                this.convenio.set(convenio);
            },
            error: (err) => {
                console.error('Error al cargar convenio:', err);
                this.error.set('Error al cargar la información del convenio');
            }
        });
    }

    onArchivoSeleccionado(event: any): void {
        const file = event.target.files[0];
        if (file) {
            this.archivoSeleccionado = file;
            this.error.set('');
        }
    }

    subirDocumento(): void {
        // Validaciones
        if (!this.archivoSeleccionado) {
            this.error.set('Por favor, selecciona un archivo');
            return;
        }

        if (!this.tipoDocumento() || this.tipoDocumento().trim() === '') {
            this.error.set('Por favor, especifica el tipo de documento');
            return;
        }

        if (!this.convenio()) {
            this.error.set('No se ha cargado la información del convenio');
            return;
        }

        this.subiendoDocumento.set(true);
        this.error.set('');

        // Crear FormData para subir el archivo con metadatos para MinIO
        const formData = new FormData();
        formData.append('archivo', this.archivoSeleccionado);
        formData.append('tipo', this.tipoDocumento());
        if (this.descripcionDocumento()) {
            formData.append('descripcion', this.descripcionDocumento());
        }
        formData.append('visibilidad', this.visibilidad());

        // Agregar metadatos para organización en MinIO
        formData.append('tipo_doc', 'convenio');
        formData.append('rut_entidad_regional', this.convenio()!.entidad_regional.entidad.rut);

        // Primero subir el archivo
        this.documentoService.subirArchivo(formData).subscribe({
            next: (documento) => {
                // Luego asociar el documento al convenio
                this.documentoService.asociarDocumentoAConvenio(this.convenioId, documento.id).subscribe({
                    next: () => {
                        this.subiendoDocumento.set(false);
                        // Redirigir de vuelta al detalle del convenio
                        this.router.navigate(['/convenios', this.convenioId]);
                    },
                    error: (err) => {
                        console.error('Error al asociar documento:', err);
                        this.error.set('Error al asociar el documento al convenio. Por favor, intente nuevamente.');
                        this.subiendoDocumento.set(false);
                    }
                });
            },
            error: (err) => {
                console.error('Error al subir documento:', err);
                this.error.set('Error al subir el documento. Por favor, intente nuevamente.');
                this.subiendoDocumento.set(false);
            }
        });
    }

    cancelar(): void {
        this.router.navigate(['/convenios', this.convenioId]);
    }

    get puedeSubir(): boolean {
        return !!this.archivoSeleccionado &&
               !!this.tipoDocumento() &&
               this.tipoDocumento().trim() !== '' &&
               !this.subiendoDocumento();
    }
}
