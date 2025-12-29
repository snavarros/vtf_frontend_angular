export interface ContratoAutocomplete {
  id: string;
  funcionario_nombre_completo: string;
  establecimiento_nombre: string;
  establecimiento_codigo: string;
  entidad_regional_nombre: string;
  fecha_inicio: string;
  fecha_termino?: string;
  tipo_contrato: string;
  cargo: string;
  jornada_horas: number;
  activo: boolean;
}
