import { Documento } from './documento.model';

/**
 * Representa la asociación entre una formación inicial y una documentación
 * con información completa de la formación inicial y del documento
 */
export interface FormacionInicialDocumentacion {
  formacion_inicial_id: string;
  formacion_inicial_nombre: string;
  documentacion: Documento;
}
