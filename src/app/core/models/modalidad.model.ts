import { Programa } from './programa.model';

export interface Modalidad {
  id: number;
  nombre: string;
  programa: Programa;
}
