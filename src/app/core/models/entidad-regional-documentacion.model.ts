import { Documento } from './documento.model';

/**
 * Representa la asociación entre una entidad regional y una documentación
 * con información completa de la entidad y del documento
 */
export interface EntidadRegionalDocumentacion {
  entidad_regional_id: string;
  documentacion: Documento;
}
