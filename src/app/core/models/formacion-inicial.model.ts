import { Funcionario } from './funcionario.model';

export interface FormacionInicial {
  id: string; // UUID
  anio_titulacion: number;
  titulo: string;
  tipo_titulo: string;
  especialidad?: string;
  institucion: string;
  tipo_institucion: string;
  duracion_carrera_semestral: number;
  modalidad_estudios: string;
  mencion?: string;
  fecha_titulacion?: string; // "YYYY-MM-DD"
  validado: boolean;
  pais_titulacion: string;
  es_predeterminado: boolean;
  funcionario: Funcionario;
}

export interface CrearFormacionInicialRequest {
  anio_titulacion: number;
  titulo: string;
  tipo_titulo: string;
  especialidad?: string;
  institucion: string;
  tipo_institucion: string;
  duracion_carrera_semestral: number;
  modalidad_estudios: string;
  mencion?: string;
  fecha_titulacion?: string; // "YYYY-MM-DD"
  validado?: boolean;
  pais_titulacion: string;
  es_predeterminado?: boolean;
  funcionario_id: string; // UUID
}

export interface ActualizarFormacionInicialRequest {
  anio_titulacion?: number;
  titulo?: string;
  tipo_titulo?: string;
  especialidad?: string;
  institucion?: string;
  tipo_institucion?: string;
  duracion_carrera_semestral?: number;
  modalidad_estudios?: string;
  mencion?: string;
  fecha_titulacion?: string;
  validado?: boolean;
  pais_titulacion?: string;
  es_predeterminado?: boolean;
}
