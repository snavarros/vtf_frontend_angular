import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Documento, CrearDocumentoRequest, ActualizarDocumentoRequest } from '../models/documento.model';
import { ConvenioDocumentacion } from '../models/convenio-documentacion.model';
import { ContratoDocumentacion } from '../models/contrato-documentacion.model';
import { EntidadRegionalDocumentacion } from '../models/entidad-regional-documentacion.model';
import { EstablecimientoDocumentacion } from '../models/establecimiento-documentacion.model';
import { FormacionInicialDocumentacion } from '../models/formacion-inicial-documentacion.model';
import { ReconocimientoOficialDocumentacion } from '../models/reconocimiento-oficial-documentacion.model';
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
   * Obtener documentos de un contrato
   */
  getDocumentosDeContrato(contratoId: string): Observable<ContratoDocumentacion[]> {
    return this.http.get<ContratoDocumentacion[]>(`${environment.apiUrl}/contratos/${contratoId}/documentos`);
  }

  /**
   * Asociar documento a un contrato
   */
  asociarDocumentoAContrato(contratoId: string, documentoId: string): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/contratos/${contratoId}/documentos/${documentoId}`, {});
  }

  /**
   * Desasociar documento de un contrato
   */
  desasociarDocumentoDeContrato(contratoId: string, documentoId: string): Observable<any> {
    return this.http.delete(`${environment.apiUrl}/contratos/${contratoId}/documentos/${documentoId}`, { responseType: 'text' });
  }

  /**
   * Obtener documentos de una entidad regional
   */
  getDocumentosDeEntidadRegional(entidadId: string): Observable<EntidadRegionalDocumentacion[]> {
    return this.http.get<EntidadRegionalDocumentacion[]>(`${environment.apiUrl}/entidades-regionales/${entidadId}/documentos`);
  }

  /**
   * Asociar documento a una entidad regional
   */
  asociarDocumentoAEntidadRegional(entidadId: string, documentoId: string): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/entidades-regionales/${entidadId}/documentos/${documentoId}`, {});
  }

  /**
   * Desasociar documento de una entidad regional
   */
  desasociarDocumentoDeEntidadRegional(entidadId: string, documentoId: string): Observable<any> {
    return this.http.delete(`${environment.apiUrl}/entidades-regionales/${entidadId}/documentos/${documentoId}`, { responseType: 'text' });
  }

  /**
   * Obtener documentos de un establecimiento
   */
  getDocumentosDeEstablecimiento(establecimientoCodigo: string): Observable<EstablecimientoDocumentacion[]> {
    return this.http.get<EstablecimientoDocumentacion[]>(`${environment.apiUrl}/establecimientos/${establecimientoCodigo}/documentos`);
  }

  /**
   * Asociar documento a un establecimiento
   */
  asociarDocumentoAEstablecimiento(establecimientoCodigo: string, documentoId: string): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/establecimientos/${establecimientoCodigo}/documentos/${documentoId}`, {});
  }

  /**
   * Desasociar documento de un establecimiento
   */
  desasociarDocumentoDeEstablecimiento(establecimientoCodigo: string, documentoId: string): Observable<any> {
    return this.http.delete(`${environment.apiUrl}/establecimientos/${establecimientoCodigo}/documentos/${documentoId}`, { responseType: 'text' });
  }

  /**
   * Obtener documentos de un reconocimiento oficial
   */
  getDocumentosDeReconocimientoOficial(reconocimientoId: string): Observable<ReconocimientoOficialDocumentacion[]> {
    return this.http.get<ReconocimientoOficialDocumentacion[]>(`${environment.apiUrl}/reconocimientos-oficiales/${reconocimientoId}/documentos`);
  }

  /**
   * Asociar documento a un reconocimiento oficial
   */
  asociarDocumentoAReconocimientoOficial(reconocimientoId: string, documentoId: string): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/reconocimientos-oficiales/${reconocimientoId}/documentos/${documentoId}`, {});
  }

  /**
   * Desasociar documento de un reconocimiento oficial
   */
  desasociarDocumentoDeReconocimientoOficial(reconocimientoId: string, documentoId: string): Observable<any> {
    return this.http.delete(`${environment.apiUrl}/reconocimientos-oficiales/${reconocimientoId}/documentos/${documentoId}`, { responseType: 'text' });
  }

  /**
   * Obtener documentos de una formación inicial
   */
  getDocumentosDeFormacionInicial(formacionInicialId: string): Observable<FormacionInicialDocumentacion[]> {
    return this.http.get<FormacionInicialDocumentacion[]>(`${environment.apiUrl}/formacion-inicial/${formacionInicialId}/documentos`);
  }

  /**
   * Asociar documento a una formación inicial
   */
  asociarDocumentoAFormacionInicial(formacionInicialId: string, documentoId: string): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/formacion-inicial/${formacionInicialId}/documentos/${documentoId}`, {});
  }

  /**
   * Desasociar documento de una formación inicial
   */
  desasociarDocumentoDeFormacionInicial(formacionInicialId: string, documentoId: string): Observable<any> {
    return this.http.delete(`${environment.apiUrl}/formacion-inicial/${formacionInicialId}/documentos/${documentoId}`, { responseType: 'text' });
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
