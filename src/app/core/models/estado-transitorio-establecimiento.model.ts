// ============= ESTADO TRANSITORIO ESTABLECIMIENTO =============

import { Establecimiento } from './establecimiento.model';

export type TipoEstado =
  | 'Funcionando'
  | 'SuspensionActividades'
  | 'CierreTransitorio'
  | 'CierreTemporal';

export type AlcanceTipo = 'Total' | 'Grupos';

export interface EstadoTransitorioEstablecimiento {
  id: string;
  establecimiento: Establecimiento;
  tipo_estado: TipoEstado;
  etiquetas: string[];
  fecha_inicio: string; // Formato: "YYYY-MM-DDTHH:MM:SS"
  fecha_fin: string | null;
  alcance_tipo: AlcanceTipo;
  grupos_afectados: number[] | null;
  motivo: string;
  activo: boolean; // Indica si el estado transitorio está activo
  fecha_creacion: string;
  fecha_actualizacion: string | null;
}

export interface CrearEstadoTransitorioRequest {
  establecimiento_codigo: string;
  tipo_estado: TipoEstado;
  etiquetas: string[];
  fecha_inicio: string; // Formato: "YYYY-MM-DDTHH:MM:SS"
  fecha_fin: string | null;
  alcance_tipo: AlcanceTipo;
  grupos_afectados: number[] | null;
  motivo: string;
}

export interface ActualizarEstadoTransitorioRequest {
  tipo_estado: TipoEstado;
  etiquetas: string[];
  fecha_inicio: string; // Formato: "YYYY-MM-DDTHH:MM:SS"
  fecha_fin: string | null;
  alcance_tipo: AlcanceTipo;
  grupos_afectados: number[] | null;
  motivo: string;
}

// Tipos de estado con etiquetas legibles
export const TIPOS_ESTADO: { value: TipoEstado; label: string; descripcion: string }[] = [
  {
    value: 'Funcionando',
    label: 'Funcionando',
    descripcion: 'Estado normal de operación'
  },
  {
    value: 'SuspensionActividades',
    label: 'Suspensión de Actividades',
    descripcion: 'Suspensión temporal de actividades'
  },
  {
    value: 'CierreTransitorio',
    label: 'Cierre Transitorio',
    descripcion: 'Cierre transitorio del establecimiento'
  },
  {
    value: 'CierreTemporal',
    label: 'Cierre Temporal',
    descripcion: 'Cierre temporal del establecimiento'
  }
];

// Helper para obtener el label de un tipo de estado
export function getTipoEstadoLabel(tipoEstado: TipoEstado): string {
  const tipo = TIPOS_ESTADO.find(t => t.value === tipoEstado);
  return tipo ? tipo.label : tipoEstado;
}
