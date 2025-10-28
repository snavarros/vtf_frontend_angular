import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { EstablecimientoService } from '../../../core/services/establecimiento.service';
import { DocumentoService } from '../../../core/services/documento.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavbarComponent } from '../../../core/components/navbar/navbar.component';
import { Establecimiento } from '../../../core/models/establecimiento.model';

@Component({
  selector: 'app-documentos-establecimiento',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  templateUrl: './documentos-establecimiento.component.html'
})
export class DocumentosEstablecimientoComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly establecimientoService = inject(EstablecimientoService);
  readonly documentoService = inject(DocumentoService);
  private readonly authService = inject(AuthService);

  establecimiento = signal<Establecimiento | null>(null);
  documentos = signal<any[]>([]);
  loading = signal(true);
  loadingDocumentos = signal(false);
  error = signal('');
  codigo = '';

  puedeGestionarDocumentos = signal(false);

  ngOnInit(): void {
    this.codigo = this.route.snapshot.paramMap.get('codigo') || '';
    this.verificarPermisos();
    this.cargarEstablecimiento();
    // TODO: Implementar cuando exista el servicio para obtener documentos por establecimiento
    // this.cargarDocumentos();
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
      error: (err) => {
        this.error.set('Error al cargar el establecimiento');
        this.loading.set(false);
        console.error('Error:', err);
      }
    });
  }

  volverADetalle(): void {
    this.router.navigate(['/establecimientos', this.codigo]);
  }

  agregarDocumento(): void {
    // TODO: Implementar navegación a formulario de agregar documento
    console.log('Agregar documento al establecimiento:', this.codigo);
  }

  descargarDocumento(documento: any): void {
    this.documentoService.descargarDocumento(documento);
  }

  visualizarDocumento(documento: any): void {
    this.documentoService.visualizarDocumento(documento);
  }

  eliminarDocumento(documentoId: string, nombreDocumento: string): void {
    if (!confirm(`¿Estás seguro de eliminar el documento "${nombreDocumento}"?`)) {
      return;
    }

    // TODO: Implementar eliminación de documento del establecimiento
    console.log('Eliminar documento:', documentoId);
  }

  getIconoDocumento(documento: any): string {
    return this.documentoService.getIconoPorTipo(documento.nombre);
  }
}
