export interface ContratoAutocomplete {
  id: string;
  funcionario: {
    id: string;
    nombre_completo: string;
    rut: string;
  };
  establecimiento: {
    codigo: string;
    nombre: string;
  };
  entidad_regional: {
    id: string;
    nombre: string;
  };
  fecha_inicio: string;
  fecha_termino?: string;
  tipo_contrato: string;
  cargo: string;
  jornada_horas: number;
  activo: boolean;
}
