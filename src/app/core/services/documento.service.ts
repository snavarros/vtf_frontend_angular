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
   * Descargar documento usando el endpoint del backend
   */
  descargarDocumento(documento: Documento): void {
    // Hacer la petición al backend para obtener el archivo
    this.http.get(`${this.apiUrl}/${documento.id}/descargar`, {
      responseType: 'blob',
      observe: 'response'
    }).subscribe({
      next: (response) => {
        // Obtener el blob del response
        const blob = response.body;
        if (!blob) {
          console.error('No se recibió el archivo');
          return;
        }

        // Crear un objeto URL temporal para el blob
        const url = window.URL.createObjectURL(blob);

        // Crear un elemento 'a' temporal para forzar la descarga
        const link = document.createElement('a');
        link.href = url;
        link.download = documento.nombre;

        // Agregar al DOM, hacer click y remover
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Liberar el objeto URL
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        console.error('Error al descargar el documento:', err);
        alert('Error al descargar el documento. Por favor, intenta nuevamente.');
      }
    });
  }

  /**
   * Visualizar documento en una nueva pestaña (con autenticación)
   */
  visualizarDocumento(documento: Documento): void {
    // Hacer la petición al backend para obtener el archivo
    this.http.get(`${this.apiUrl}/${documento.id}/descargar`, {
      responseType: 'blob',
      observe: 'response'
    }).subscribe({
      next: (response) => {
        // Obtener el blob del response
        const blob = response.body;
        if (!blob) {
          console.error('No se recibió el archivo');
          return;
        }

        // Crear un objeto URL temporal para el blob
        const url = window.URL.createObjectURL(blob);

        // Abrir en una nueva pestaña
        window.open(url, '_blank');

        // Liberar el objeto URL después de un delay
        // para dar tiempo a que se abra la ventana
        setTimeout(() => {
          window.URL.revokeObjectURL(url);
        }, 100);
      },
      error: (err) => {
        console.error('Error al visualizar el documento:', err);
        alert('Error al visualizar el documento. Por favor, intenta nuevamente.');
      }
    });
  }

  /**
   * Obtener icono según el tipo de archivo
   */
  getIconoPorTipo(nombre: string): string {
    //console.log('Obteniendo icono para el archivo:', nombre);
    const extension = nombre.split('.').pop()?.toLowerCase();
    //console.log('Extensión del archivo:', extension);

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
