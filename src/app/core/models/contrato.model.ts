
export interface Contrato {
  id: string; // UUID
  funcionario_id: string; // UUID
  funcionario_nombre_completo: string;
  establecimiento_codigo: string;
  establecimiento_nombre: string;
  entidad_regional_id: string; // UUID
  entidad_regional_nombre: string;
  fecha_inicio: string;
  fecha_termino: string | null;
  hora_inicio: string; // "HH:MM:SS"
  hora_termino: string; // "HH:MM:SS"
  remuneracion_contractual: number;
  tipo_contrato: TipoContrato;
  cargo: string;
  jornada_horas: number;
  activo: boolean;
}

export type TipoContrato = 'Indefinido' | 'Plazo Fijo' | 'Honorarios' | 'Reemplazo';

export interface CrearContratoRequest {
  funcionario_id: string; // UUID
  establecimiento_codigo: string;
  entidad_regional_id: string; // UUID
  fecha_inicio: string; // "YYYY-MM-DD"
  fecha_termino?: string; // "YYYY-MM-DD"
  hora_inicio: string; // "HH:MM:SS"
  hora_termino: string; // "HH:MM:SS"
  remuneracion_contractual: number;
  tipo_contrato: TipoContrato;
  cargo: string;
  jornada_horas: number;
  activo: boolean;
}

export interface ActualizarContratoRequest {
  funcionario_id: string; // UUID
  establecimiento_codigo: string;
  entidad_regional_id: string; // UUID
  fecha_inicio: string; // "YYYY-MM-DD"
  fecha_termino?: string; // "YYYY-MM-DD"
  hora_inicio: string; // "HH:MM:SS"
  hora_termino: string; // "HH:MM:SS"
  remuneracion_contractual: number;
  tipo_contrato: TipoContrato;
  cargo: string;
  jornada_horas: number;
  activo: boolean;
}