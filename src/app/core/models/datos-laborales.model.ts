import { Contrato } from './contrato.model';

export interface DatosLaborales {
  id: string; // UUID
  funcion_principal: string;
  contrato: Contrato;
  horas_directivas: number;
  horas_tecnico_pedagogicas: number;
  horas_aula: number;
  total_horas: number; // Calculado: suma de las 3 horas anteriores (máximo 44)
  remuneracion_promedio_ultimos_12_meses: number;
  acreditacion_brp: string;
}

export interface CrearDatosLaboralesRequest {
  funcion_principal: string;
  contrato_id: string; // UUID
  horas_directivas: number;
  horas_tecnico_pedagogicas: number;
  horas_aula: number;
  remuneracion_promedio_ultimos_12_meses: number;
  acreditacion_brp: string;
}

export interface ActualizarDatosLaboralesRequest {
  funcion_principal?: string;
  horas_directivas?: number;
  horas_tecnico_pedagogicas?: number;
  horas_aula?: number;
  remuneracion_promedio_ultimos_12_meses?: number;
  acreditacion_brp?: string;
}
