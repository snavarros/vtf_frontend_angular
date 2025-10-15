
export interface Contrato {
  id: string; // UUID
  funcionario_id: string; // UUID
  funcionario_nombre: string;
  establecimiento_codigo: string;
  establecimiento_nombre: string;
  entidad_id: number;
  entidad_nombre: string;
  fecha_inicio: string;
  fecha_termino: string | null;
  sueldo_bruto: number;
  tipo_contrato: TipoContrato;
  cargo: string;
  horas_semanales: number;
  activo: boolean;
  fecha_creacion: string;
}

export type TipoContrato = 'Indefinido' | 'Plazo Fijo' | 'Honorarios' | 'Reemplazo';

export interface CrearContratoRequest {
  funcionario_id: string; // UUID
  establecimiento_codigo: string;
  entidad_id: number;
  fecha_inicio: string; // "YYYY-MM-DD"
  fecha_termino?: string; // "YYYY-MM-DD"
  sueldo_bruto: number;
  tipo_contrato: TipoContrato;
  cargo: string;
  horas_semanales: number;
  activo: boolean;
}