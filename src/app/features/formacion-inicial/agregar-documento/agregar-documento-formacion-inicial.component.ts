import { CommonModule } from "@angular/common";
import { Component, inject, OnInit, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { NavbarComponent } from "../../../core/components/navbar/navbar.component";
import { DocumentoService } from "../../../core/services/documento.service";
import { AuthService } from "../../../core/services/auth.service";
import { FormacionInicialService } from "../../../core/services/formacion-inicial.service";
import { FormacionInicial } from "../../../core/models/formacion-inicial.model";

@Component({
    selector: 'app-agregar-documento-formacion-inicial',
    standalone: true,
    imports: [CommonModule, NavbarComponent],
    templateUrl: './agregar-documento-formacion-inicial.component.html'
})
export class AgregarDocumentoFormacionInicialComponent implements OnInit {
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly documentoService = inject(DocumentoService);
    private readonly authService = inject(AuthService);
    private readonly formacionService = inject(FormacionInicialService);

    formacionInicialId = '';
    formacion = signal<FormacionInicial | null>(null);
    archivoSeleccionado: File | null = null;
    tipoDocumento = signal('');
    descripcionDocumento = signal('');
    visibilidad = signal<'Publico' | 'Privado' | 'Restringido'>('Privado');

    subiendoDocumento = signal(false);
    error = signal('');

    ngOnInit(): void {
        this.formacionInicialId = this.route.snapshot.paramMap.get('id') || '';

        // Verificar permisos
        if (!this.authService.hasAnyPermission(['documentacion:crear', 'documentacion:gestionar'])) {
            this.router.navigate(['/formacion-inicial', this.formacionInicialId]);
        }

        // Cargar la formación inicial para obtener los metadatos
        this.formacionService.getFormacionInicialPorId(this.formacionInicialId).subscribe({
            next: (formacion) => {
                this.formacion.set(formacion);
            },
            error: (err) => {
                console.error('Error al cargar formación inicial:', err);
                this.error.set('Error al cargar la información de la formación inicial');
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

        if (!this.formacion()) {
            this.error.set('No se ha cargado la información de la formación inicial');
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
        formData.append('tipo_doc', 'formacion_inicial');
        formData.append('rut_funcionario', this.formacion()!.funcionario.rut);

        // Primero subir el archivo
        this.documentoService.subirArchivo(formData).subscribe({
            next: (documento) => {
                // Luego asociar el documento a la formación inicial
                this.documentoService.asociarDocumentoAFormacionInicial(this.formacionInicialId, documento.id).subscribe({
                    next: () => {
                        this.subiendoDocumento.set(false);
                        // Redirigir de vuelta a los documentos de formación inicial
                        this.router.navigate(['/formacion-inicial', this.formacionInicialId, 'documentos']);
                    },
                    error: (err) => {
                        console.error('Error al asociar documento:', err);
                        this.error.set('Error al asociar el documento a la formación inicial. Por favor, intente nuevamente.');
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
        this.router.navigate(['/formacion-inicial', this.formacionInicialId, 'documentos']);
    }

    get puedeSubir(): boolean {
        return !!this.archivoSeleccionado &&
               !!this.tipoDocumento() &&
               this.tipoDocumento().trim() !== '' &&
               !this.subiendoDocumento();
    }
}
