import { Documento } from './documento.model';

/**
 * Representa la asociación entre un reconocimiento oficial y una documentación
 * con información completa del reconocimiento y del documento
 */
export interface ReconocimientoOficialDocumentacion {
  reconocimiento_oficial_id: string;
  documentacion: Documento;
}
