import { Provincia } from './provincia.model';

export interface Comuna {
  id: number;
  nombre: string;
  provincia: Provincia;
}
