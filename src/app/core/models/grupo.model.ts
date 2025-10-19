export interface Grupo {
  id_grupo: number;
  letra: string;
  correl_grupo: number;
  nivel_id: number;
  nivel_nombre: string;
  establecimiento_codigo: string;
  establecimiento_nombre: string;
  capacidad_atencion: number;
  capacidad_fisica: number;
  capacidad_disponible: number;
}

export interface CrearGrupoRequest {
  letra: string;
  correl_grupo: number;
  nivel_id: number;
  establecimiento_codigo: string;
  capacidad_atencion: number;
  capacidad_fisica: number;
}

export interface ActualizarGrupoRequest {
  letra: string;
  correl_grupo: number;
  nivel_id: number;
  establecimiento_codigo: string;
  capacidad_atencion: number;
  capacidad_fisica: number;
}
