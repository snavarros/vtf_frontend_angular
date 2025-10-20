
import { Comuna } from './comuna.model';

export interface Funcionario {
  id: string; // UUID
  rut: string;
  nombre: string;
  primer_apellido: string;
  segundo_apellido: string | null;
  email: string;
  telefono: string  | null;
  direccion: string;
  direccion_numero: number;
  comuna: Comuna;
  fecha_nacimiento: string | null;
  sexo: string;
  nacionalidad: string | null;
  etnia: string | null;
  estado_civil: string | null;
}

export interface CrearFuncionarioRequest {
  rut: string;
  nombre: string;
  primer_apellido: string;
  segundo_apellido: string | null;
  email: string;
  telefono: string | null;
  direccion: string;
  direccion_numero: number;
  comuna_id: number;
  fecha_nacimiento: string | null; // "YYYY-MM-DD"
  sexo: string;
  nacionalidad: string | null;
  etnia: string | null;
  estado_civil: string | null;
}

export interface ActualizarFuncionarioRequest {
  rut: string;
  nombre: string;
  primer_apellido: string;
  segundo_apellido: string | null;
  email: string;
  telefono: string | null;
  direccion: string;
  direccion_numero: number;
  comuna_id: number;
  fecha_nacimiento: string | null; // "YYYY-MM-DD"
  sexo: string;
  nacionalidad: string | null;
  etnia: string | null;
  estado_civil: string | null;
}