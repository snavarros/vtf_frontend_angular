import { Documento } from './documento.model';

/**
 * Representa la asociación entre un convenio y una documentación
 * con información completa del convenio y del documento
 */
export interface ConvenioDocumentacion {
  convenio_id: string;
  convenio_establecimiento_nombre: string;
  convenio_entidad_nombre: string;
  documentacion: Documento;
}
