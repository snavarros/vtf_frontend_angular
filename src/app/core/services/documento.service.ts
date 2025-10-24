import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Documento, CrearDocumentoRequest, ActualizarDocumentoRequest } from '../models/documento.model';
import { ConvenioDocumentacion } from '../models/convenio-documentacion.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class DocumentoService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/documentos`;

  /**
   * Obtener todos los documentos
   */
  getDocumentos(): Observable<Documento[]> {
    return this.http.get<Documento[]>(this.apiUrl);
  }

  /**
   * Obtener un documento por ID
   */
  getDocumento(id: string): Observable<Documento> {
    return this.http.get<Documento>(`${this.apiUrl}/${id}`);
  }

  /**
   * Crear un nuevo documento
   */
  crearDocumento(data: CrearDocumentoRequest): Observable<Documento> {
    return this.http.post<Documento>(this.apiUrl, data);
  }

  /**
   * Actualizar un documento existente
   */
  actualizarDocumento(id: string, data: ActualizarDocumentoRequest): Observable<Documento> {
    return this.http.put<Documento>(`${this.apiUrl}/${id}`, data);
  }

  /**
   * Eliminar un documento
   */
  eliminarDocumento(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }

  /**
   * Subir un archivo
   */
  subirArchivo(formData: FormData): Observable<Documento> {
    return this.http.post<Documento>(`${this.apiUrl}/upload`, formData);
  }

  /**
   * Obtener documentos de un convenio con información completa
   */
  getDocumentosDeConvenio(convenioId: string): Observable<ConvenioDocumentacion[]> {
    return this.http.get<ConvenioDocumentacion[]>(`${environment.apiUrl}/convenios/${convenioId}/documentos`);
  }

  /**
   * Asociar documento a un convenio
   */
  asociarDocumentoAConvenio(convenioId: string, documentoId: string): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/convenios/${convenioId}/documentos/${documentoId}`, {});
  }

  /**
   * Desasociar documento de un convenio
   */
  desasociarDocumentoDeConvenio(convenioId: string, documentoId: string): Observable<any> {
    return this.http.delete(`${environment.apiUrl}/convenios/${convenioId}/documentos/${documentoId}`, { responseType: 'text' });
  }

  /**
   * Obtener URL de descarga del documento
   */
  getUrlDescarga(documento: Documento): string {
    // Si el documento está en disco duro local, construir URL del servidor
    if (documento.tipo_almacenamiento === 'DiscoDuro') {
      return `${environment.apiUrl}/archivos/${documento.ruta_almacenamiento}`;
    }
    // Para otros tipos de almacenamiento, usar la ruta directamente
    return documento.ruta_almacenamiento;
  }

  /**
   * Descargar documento
   */
  descargarDocumento(documento: Documento): void {
    const url = this.getUrlDescarga(documento);
    const link = document.createElement('a');
    link.href = url;
    link.download = documento.nombre;
    link.click();
  }

  /**
   * Obtener icono según el tipo de archivo
   */
  getIconoPorTipo(nombre: string): string {
    console.log('Obteniendo icono para el archivo:', nombre);
    const extension = nombre.split('.').pop()?.toLowerCase();
    console.log('Extensión del archivo:', extension);

    switch (extension) {
      case 'pdf':
        return 'pdf';
      case 'doc':
      case 'docx':
        return 'word';
      case 'xls':
      case 'xlsx':
        return 'excel';
      case 'ppt':
      case 'pptx':
        return 'powerpoint';
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
        return 'image';
      case 'zip':
      case 'rar':
      case '7z':
        return 'archive';
      default:
        return 'file';
    }
  }
}
