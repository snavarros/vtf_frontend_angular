import { Documento } from './documento.model';

/**
 * Representa la asociación entre un establecimiento y una documentación
 * con información completa del establecimiento y del documento
 */
export interface EstablecimientoDocumentacion {
  establecimiento_codigo: string;
  documentacion: Documento;
}
