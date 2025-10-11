import { Entidad } from './entidad.model';
import { Establecimiento } from './establecimiento.model';

export interface Convenio {
  id: string; // UUID
  entidad: Entidad;
  establecimiento: Establecimiento;
  fecha_inicio: string;
  fecha_termino: string | null;
  activo: boolean;
  created_at: string;
}

export interface CrearConvenioRequest {
  entidad_id: number;
  establecimiento_codigo: string;
  fecha_inicio: string; // YYYY-MM-DD
  fecha_termino: string | null; // YYYY-MM-DD o null
  activo: boolean;
}

export interface ActualizarConvenioRequest {
  entidad_id: number;
  establecimiento_codigo: string;
  fecha_inicio: string; // YYYY-MM-DD
  fecha_termino: string | null; // YYYY-MM-DD o null
  activo: boolean;
}
