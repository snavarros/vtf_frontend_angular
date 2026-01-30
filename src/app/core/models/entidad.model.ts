// ============= ENTIDAD =============

import { Comuna } from './comuna.model';

export interface Entidad {
  id: string;
  rut: string;
  nombre: string;
  tipo: TipoEntidad;
  subtitulo: number;
  comuna: Comuna;
  rut_representante: string;
  nombre_representante: string;
  email_representante: string[];
  telefono_representante: string[];
  activa: boolean;
  fecha_creacion: string;
}

export type TipoEntidad = 'ONG' | 'Municipalidad' | 'Corporacion Municipal' | 'Universidad Privada' | 'SLEP' | 'Universidad Estatal';

export interface CrearEntidadRequest {
  rut: string;
  nombre: string;
  tipo: TipoEntidad;
  comuna_id: number;
  rut_representante: string;
  nombre_representante: string;
  email_representante: string[];
  telefono_representante: string[];
  activa: boolean;
}

export interface ActualizarEntidadRequest {
  rut: string;
  nombre: string;
  tipo: TipoEntidad;
  comuna_id: number;
  rut_representante: string;
  nombre_representante: string;
  email_representante: string[];
  telefono_representante: string[];
  activa: boolean;
}

export interface EntidadesPaginadas {
  data: Entidad[];
  total: number;
  page: number;
  limit: number;
}

// ============= ENTIDAD REGIONAL =============

import { Region } from './region.model';

export interface EntidadRegional {
  id: string;
  entidad: Entidad;
  region: Region;
  fecha_inicio: string;
  fecha_termino: string | null;
  activa: boolean;
}

export interface CrearEntidadRegionalRequest {
  entidad_id: string;
  region_codigo: number;
  fecha_inicio: string; // "YYYY-MM-DD"
  fecha_termino: string | null; // "YYYY-MM-DD" o null
  activa: boolean;
}

export interface ActualizarEntidadRegionalRequest {
  entidad_id: string;
  region_codigo: number;
  fecha_inicio: string;
  fecha_termino: string | null;
  activa: boolean;
}

export interface EntidadesRegionalesPaginadas {
  data: EntidadRegional[];
  total: number;
  page: number;
  limit: number;
}
