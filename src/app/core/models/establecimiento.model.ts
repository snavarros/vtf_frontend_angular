// ============= ESTABLECIMIENTO =============

import { Comuna } from './comuna.model';
import { Modalidad } from './modalidad.model';

export interface Establecimiento {
  codigo: string;
  rbd: string | null;
  nombre: string;
  direccion: string | null;
  direccion_numero: number | null;
  latitud: number | null;
  longitud: number | null;
  ruralidad: string;
  zona_extrema: boolean;
  estado: string;
  fecha_creacion: string;
  fecha_apertura: string;
  telefono: string | null;
  email: string | null;
  modalidad: Modalidad;
  comuna: Comuna;
  dependencia: string;
  jornada: string;
  administracion: string;
  financiamiento: string;
  capacidad_atencion: number;
  capacidad_fisica: number;
  creado_el: string;
  actualizado_el: string;
}

export interface CrearEstablecimientoRequest {
  codigo: string;
  rbd: string | null;
  nombre: string;
  direccion: string | null;
  direccion_numero: number | null;
  latitud: number | null;
  longitud: number | null;
  ruralidad: string;
  zona_extrema: boolean;
  estado: string;
  fecha_creacion: string; // "YYYY-MM-DD HH:MM:SS"
  fecha_apertura: string; // "YYYY-MM-DD HH:MM:SS"
  telefono: string | null;
  email: string | null;
  modalidad: number;
  comuna: number;
  dependencia: string;
  jornada: string;
  administracion: string;
  financiamiento: string;
  capacidad_atencion: number;
  capacidad_fisica: number;
}

export interface ActualizarEstablecimientoRequest {
  codigo: string;
  rbd: string | null;
  nombre: string;
  direccion: string | null;
  direccion_numero: number | null;
  latitud: number | null;
  longitud: number | null;
  ruralidad: string;
  zona_extrema: boolean;
  estado: string;
  fecha_creacion: string; // "YYYY-MM-DD HH:MM:SS"
  fecha_apertura: string; // "YYYY-MM-DD HH:MM:SS"
  telefono: string | null;
  email: string | null;
  modalidad: number;
  comuna: number;
  dependencia: string;
  jornada: string;
  administracion: string;
  financiamiento: string;
  capacidad_atencion: number;
  capacidad_fisica: number;
}

export interface EstablecimientosPaginados {
  data: Establecimiento[];
  total: number;
  page: number;
  limit: number;
}
