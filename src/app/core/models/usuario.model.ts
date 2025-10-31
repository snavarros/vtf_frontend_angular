// ============= USUARIO =============

export interface Rol {
  id: number;
  nombre: string;
  permisos: string[];
}

export interface Scope {
  region_id: number | null;
  programa_id: number | null;
  entidad_id: string | null;
  establecimiento_codigo: string | null;
}

export interface Usuario {
  id: string;
  rut: string;
  email: string;
  nombre: string;
  primer_apellido: string;
  segundo_apellido: string | null;
  telefono: string;
  rol: Rol;
  scope: Scope;
  activo: boolean;
  email_verificado: boolean;
  fecha_creacion: string;
  ultima_conexion: string | null;
}

export interface CrearUsuarioRequest {
  rut: string;
  email: string;
  password: string;
  nombre: string;
  primer_apellido: string;
  segundo_apellido: string | null;
  telefono: string;
  rol_id: number;
  region_id: number | null;
  programa_id: number | null;
  entidad_id: string | null;
  establecimiento_codigo: string | null;
}

export interface ActualizarUsuarioRequest {
  rut: string;
  email: string;
  password: string | null;
  nombre: string;
  primer_apellido: string;
  segundo_apellido: string | null;
  telefono: string;
  rol_id: number;
  region_id: number | null;
  programa_id: number | null;
  entidad_id: string | null;
  establecimiento_codigo: string | null;
  activo: boolean;
}

export interface RolDisponible {
  id: number;
  nombre: string;
  descripcion: string | null;
  permisos: string[];
}

export interface CrearUsuarioResponse {
  usuario_id: string;
  email: string;
  rut: string;
  mensaje: string;
}
