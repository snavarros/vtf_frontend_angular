import { Documento } from './documento.model';

/**
 * Representa la asociación entre un contrato y una documentación
 * con información completa del contrato y del documento
 */
export interface ContratoDocumentacion {
  contrato_id: string;
  documentacion: Documento;
}
