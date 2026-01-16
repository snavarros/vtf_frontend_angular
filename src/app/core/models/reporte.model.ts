/**
 * Modelos para el sistema de reportes PDF
 */

export type TipoReporte = 'entidades_regionales' | 'grupos';

export interface SolicitudReporteEntidadesRegionalesRequest {
  periodo: string; // Formato: 'YYYY-MM' ej: '2025-01'
  programa_id?: number; // ID del programa (i32) opcional
  formato: 'PDF' | 'XLSX';
  tipo?: TipoReporte; // Tipo de reporte (default: 'entidades_regionales')
}

export interface SolicitudReporteResponse {
  job_id: string;
  mensaje: string;
  estado: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
}

export interface EstadoReporteJob {
  job_id: string;
  tipo: string;
  periodo: string;
  estado: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  formato?: string;
  archivo_path: string | null;
  archivo_url: string | null;
  error_mensaje: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export type EstadoReporte = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
export type FormatoReporte = 'PDF' | 'XLSX';
