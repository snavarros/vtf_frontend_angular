import { Programa } from './programa.model';

export interface Modalidad {
  id: number;
  nombre: string;
  cod_modal: number;
  programa: Programa;
}
