// ============= ESTABLECIMIENTO =============

export interface Establecimiento {
  codigo: string;
  rbd: string;
  nombre: string;
  direccion: string;
  direccion_numero: number;
  latitud?: number;
  longitud?: number;
  ruralidad: string;
  zona_extrema: boolean;
  estado: string;
  fecha_creacion: string;
  fecha_apertura: string;
  telefono?: string;
  email?: string;
  comuna: number;
  comuna_nombre: string;
  modalidad: number;
  modalidad_nombre: string;
  dependencia: string;
  jornada: string;
  administracion: string;
  financiamiento: string;
  capacidad_sala_cuna?: number;
  capacidad_medio_menor?: number;
  capacidad_medio_mayor?: number;
  capacidad_transicion_menor?: number;
  capacidad_transicion_mayor?: number;
}

export interface CrearEstablecimientoRequest {
  codigo: string;
  rbd: string;
  nombre: string;
  direccion: string;
  direccion_numero: number;
  latitud?: number;
  longitud?: number;
  ruralidad: string;
  zona_extrema: boolean;
  estado: string;
  fecha_creacion: string; // "YYYY-MM-DD HH:MM:SS"
  fecha_apertura: string; // "YYYY-MM-DD HH:MM:SS"
  telefono?: string;
  email?: string;
  comuna: number;
  modalidad: number;
  dependencia: string;
  jornada: string;
  administracion: string;
  financiamiento: string;
  capacidad_sala_cuna?: number;
  capacidad_medio_menor?: number;
  capacidad_medio_mayor?: number;
  capacidad_transicion_menor?: number;
  capacidad_transicion_mayor?: number;
}

export interface ActualizarEstablecimientoRequest {
  rbd?: string;
  nombre?: string;
  direccion?: string;
  direccion_numero?: number;
  latitud?: number;
  longitud?: number;
  ruralidad?: string;
  zona_extrema?: boolean;
  estado?: string;
  fecha_apertura?: string;
  telefono?: string;
  email?: string;
  comuna?: number;
  modalidad?: number;
  dependencia?: string;
  jornada?: string;
  administracion?: string;
  financiamiento?: string;
  capacidad_sala_cuna?: number;
  capacidad_medio_menor?: number;
  capacidad_medio_mayor?: number;
  capacidad_transicion_menor?: number;
  capacidad_transicion_mayor?: number;
}
