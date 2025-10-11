export interface Convenio {
  id: number;
  numero: string;
  nombre: string;
  entidad_id: number;
  entidad_nombre: string;
  tipo: TipoConvenio;
  fecha_inicio: string;
  fecha_termino: string;
  monto: number;
  estado: EstadoConvenio;
  descripcion?: string;
  resolucion?: string;
  fecha_creacion: string;
}

export type TipoConvenio =
  | 'Marco'
  | 'Específico'
  | 'Complementario';

export type EstadoConvenio =
  | 'Vigente'
  | 'Vencido'
  | 'Suspendido'
  | 'Terminado';

export interface CrearConvenioRequest {
  numero: string;
  nombre: string;
  entidad_id: number;
  tipo: TipoConvenio;
  fecha_inicio: string;
  fecha_termino: string;
  monto: number;
  estado: EstadoConvenio;
  descripcion?: string;
  resolucion?: string;
}

export interface ActualizarConvenioRequest {
  numero?: string;
  nombre?: string;
  entidad_id?: number;
  tipo?: TipoConvenio;
  fecha_inicio?: string;
  fecha_termino?: string;
  monto?: number;
  estado?: EstadoConvenio;
  descripcion?: string;
  resolucion?: string;
}
