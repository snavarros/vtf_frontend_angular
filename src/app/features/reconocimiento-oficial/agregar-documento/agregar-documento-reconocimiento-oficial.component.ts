import { CommonModule } from "@angular/common";
import { Component, inject, OnInit, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { NavbarComponent } from "../../../core/components/navbar/navbar.component";
import { DocumentoService } from "../../../core/services/documento.service";
import { AuthService } from "../../../core/services/auth.service";
import { ReconocimientoOficialService } from "../../../core/services/reconocimiento-oficial.service";
import { ReconocimientoOficial } from "../../../core/models/reconocimiento-oficial.model";

@Component({
    selector: 'app-agregar-documento-reconocimiento-oficial',
    standalone: true,
    imports: [CommonModule, NavbarComponent],
    templateUrl: './agregar-documento-reconocimiento-oficial.component.html'
})
export class AgregarDocumentoReconocimientoOficialComponent implements OnInit {
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly documentoService = inject(DocumentoService);
    private readonly authService = inject(AuthService);
    private readonly reconocimientoService = inject(ReconocimientoOficialService);

    reconocimientoId = '';
    reconocimiento = signal<ReconocimientoOficial | null>(null);
    archivoSeleccionado: File | null = null;
    tipoDocumento = signal('');
    descripcionDocumento = signal('');
    visibilidad = signal<'Publico' | 'Privado' | 'Restringido'>('Privado');

    subiendoDocumento = signal(false);
    error = signal('');

    ngOnInit(): void {
        this.reconocimientoId = this.route.snapshot.paramMap.get('id') || '';

        // Verificar permisos
        if (!this.authService.hasAnyPermission(['documentacion:crear', 'documentacion:gestionar'])) {
            this.router.navigate(['/reconocimiento-oficial', this.reconocimientoId]);
        }

        // Cargar el reconocimiento oficial para obtener los metadatos
        this.reconocimientoService.getReconocimientoPorId(this.reconocimientoId).subscribe({
            next: (reconocimiento) => {
                this.reconocimiento.set(reconocimiento);
            },
            error: (err) => {
                console.error('Error al cargar reconocimiento oficial:', err);
                this.error.set('Error al cargar la información del reconocimiento oficial');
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

        if (!this.reconocimiento()) {
            this.error.set('No se ha cargado la información del reconocimiento oficial');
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
        formData.append('tipo_doc', 'reconocimiento_oficial');
        formData.append('codigo_establecimiento', this.reconocimiento()!.establecimiento.codigo);

        // Primero subir el archivo
        this.documentoService.subirArchivo(formData).subscribe({
            next: (documento) => {
                // Luego asociar el documento al reconocimiento oficial
                this.documentoService.asociarDocumentoAReconocimientoOficial(this.reconocimientoId, documento.id).subscribe({
                    next: () => {
                        this.subiendoDocumento.set(false);
                        // Redirigir de vuelta a los documentos del reconocimiento oficial
                        this.router.navigate(['/reconocimiento-oficial', this.reconocimientoId, 'documentos']);
                    },
                    error: (err) => {
                        console.error('Error al asociar documento:', err);
                        this.error.set('Error al asociar el documento al reconocimiento oficial. Por favor, intente nuevamente.');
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
        this.router.navigate(['/reconocimiento-oficial', this.reconocimientoId, 'documentos']);
    }

    get puedeSubir(): boolean {
        return !!this.archivoSeleccionado &&
               !!this.tipoDocumento() &&
               this.tipoDocumento().trim() !== '' &&
               !this.subiendoDocumento();
    }
}
