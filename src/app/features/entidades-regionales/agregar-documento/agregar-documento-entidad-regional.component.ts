import { CommonModule } from "@angular/common";
import { Component, inject, OnInit, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { NavbarComponent } from "../../../core/components/navbar/navbar.component";
import { DocumentoService } from "../../../core/services/documento.service";
import { AuthService } from "../../../core/services/auth.service";
import { EntidadService } from "../../../core/services/entidad.service";
import { EntidadRegional } from "../../../core/models/entidad.model";

@Component({
    selector: 'app-agregar-documento-entidad-regional',
    standalone: true,
    imports: [CommonModule, NavbarComponent],
    templateUrl: './agregar-documento-entidad-regional.component.html'
})
export class AgregarDocumentoEntidadRegionalComponent implements OnInit {
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly documentoService = inject(DocumentoService);
    private readonly authService = inject(AuthService);
    private readonly entidadService = inject(EntidadService);

    entidadRegionalId = '';
    entidadRegional = signal<EntidadRegional | null>(null);
    archivoSeleccionado: File | null = null;
    tipoDocumento = signal('');
    descripcionDocumento = signal('');
    visibilidad = signal<'Publico' | 'Privado' | 'Restringido'>('Privado');

    subiendoDocumento = signal(false);
    error = signal('');

    ngOnInit(): void {
        this.entidadRegionalId = this.route.snapshot.paramMap.get('id') || '';

        // Verificar permisos
        if (!this.authService.hasAnyPermission(['documentacion:crear', 'documentacion:gestionar'])) {
            this.router.navigate(['/entidades-regionales', this.entidadRegionalId]);
        }

        // Cargar la entidad regional para obtener los metadatos
        this.entidadService.getEntidadRegional(this.entidadRegionalId).subscribe({
            next: (entidad) => {
                this.entidadRegional.set(entidad);
            },
            error: (err) => {
                console.error('Error al cargar entidad regional:', err);
                this.error.set('Error al cargar la información de la entidad regional');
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

        if (!this.entidadRegional()) {
            this.error.set('No se ha cargado la información de la entidad regional');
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
        formData.append('tipo_doc', 'entidad_regional');
        formData.append('rut_entidad_regional', this.entidadRegional()!.entidad.rut);
        formData.append('region', this.entidadRegional()!.region.nombre);

        // Primero subir el archivo
        this.documentoService.subirArchivo(formData).subscribe({
            next: (documento) => {
                // Luego asociar el documento a la entidad regional
                this.documentoService.asociarDocumentoAEntidadRegional(this.entidadRegionalId, documento.id).subscribe({
                    next: () => {
                        this.subiendoDocumento.set(false);
                        // Redirigir de vuelta a los documentos de la entidad regional
                        this.router.navigate(['/entidades-regionales', this.entidadRegionalId, 'documentos']);
                    },
                    error: (err) => {
                        console.error('Error al asociar documento:', err);
                        this.error.set('Error al asociar el documento a la entidad regional. Por favor, intente nuevamente.');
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
        this.router.navigate(['/entidades-regionales', this.entidadRegionalId, 'documentos']);
    }

    get puedeSubir(): boolean {
        return !!this.archivoSeleccionado &&
               !!this.tipoDocumento() &&
               this.tipoDocumento().trim() !== '' &&
               !this.subiendoDocumento();
    }
}
