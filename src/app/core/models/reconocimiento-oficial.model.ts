import { Establecimiento } from './establecimiento.model';

export type EstadoReconocimiento = 'Solicitado' | 'Aprobado' | 'Revocado' | 'Rechazado';

export interface ReconocimientoOficial {
  id: string; // UUID
  establecimiento: Establecimiento;
  fecha_solicitud: string; // "YYYY-MM-DD"
  fecha_emision?: string; // "YYYY-MM-DD"
  estado: EstadoReconocimiento;
  fecha_revocacion?: string; // "YYYY-MM-DD"
  observaciones?: string;
  razon_revocacion?: string;
  activo: boolean;
}

export interface CrearReconocimientoOficialRequest {
  establecimiento_codigo: string;
  fecha_solicitud: string; // "YYYY-MM-DD"
  estado: EstadoReconocimiento;
  observaciones?: string;
}

export interface AprobarReconocimientoRequest {
  fecha_emision: string; // "YYYY-MM-DD"
  observaciones?: string;
}

export interface RechazarReconocimientoRequest {
  observaciones: string;
}

export interface RevocarReconocimientoRequest {
  fecha_revocacion: string; // "YYYY-MM-DD"
  razon_revocacion: string;
}
