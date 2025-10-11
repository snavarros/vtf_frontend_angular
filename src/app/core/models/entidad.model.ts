// ============= ENTIDAD =============

export interface Entidad {
  id: number;
  rut: string;
  nombre: string;
  tipo: TipoEntidad;
  comuna_id: number;
  comuna_nombre: string;
  rut_representante: string;
  nombre_representante: string;
  email_representante: string;
  telefono_representante: string;
  activa: boolean;
  fecha_creacion: string;
}

export type TipoEntidad = 'ONG' | 'Fundación' | 'Corporación' | 'Municipal' | 'Otra';

export interface CrearEntidadRequest {
  rut: string;
  nombre: string;
  tipo: TipoEntidad;
  comuna_id: number;
  rut_representante: string;
  nombre_representante: string;
  email_representante: string;
  telefono_representante: string;
  activa: boolean;
}

export interface ActualizarEntidadRequest {
  rut?: string;
  nombre?: string;
  tipo?: TipoEntidad;
  comuna_id?: number;
  rut_representante?: string;
  nombre_representante?: string;
  email_representante?: string;
  telefono_representante?: string;
  activa?: boolean;
}

// ============= ENTIDAD REGIONAL =============

export interface EntidadRegional {
  id: number;
  entidad_id: number;
  entidad_nombre: string;
  region_codigo: number;
  region_nombre: string;
  fecha_inicio: string;
  fecha_termino?: string;
  activa: boolean;
}

export interface CrearEntidadRegionalRequest {
  entidad_id: number;
  region_codigo: number;
  fecha_inicio: string; // "YYYY-MM-DD"
  fecha_termino?: string; // "YYYY-MM-DD"
  activa: boolean;
}

export interface ActualizarEntidadRegionalRequest {
  fecha_inicio?: string;
  fecha_termino?: string;
  activa?: boolean;
}
