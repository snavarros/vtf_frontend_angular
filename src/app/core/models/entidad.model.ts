// ============= ENTIDAD =============

import { Comuna } from './comuna.model';

export interface Entidad {
  id: number;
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

export type TipoEntidad = 'ONG' | 'Municipalidad' | 'CorporacionMunicipal' | 'UniversidadPrivada' | 'SLEP' | 'UniversidadEstatal';

export interface CrearEntidadRequest {
  id: number;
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

// ============= ENTIDAD REGIONAL =============

import { Region } from './region.model';

export interface EntidadRegional {
  id: number;
  entidad: Entidad;
  region: Region;
  fecha_inicio: string;
  fecha_termino: string | null;
  activa: boolean;
}

export interface CrearEntidadRegionalRequest {
  id: number;
  entidad_id: number;
  region_codigo: number;
  fecha_inicio: string; // "YYYY-MM-DD"
  fecha_termino: string | null; // "YYYY-MM-DD" o null
  activa: boolean;
}

export interface ActualizarEntidadRegionalRequest {
  entidad_id: number;
  region_codigo: number;
  fecha_inicio: string;
  fecha_termino: string | null;
  activa: boolean;
}
