// ============= AUTENTICACIÓN =============

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface RefreshTokenRequest {
  refresh_token: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  nueva_password: string;
}

export interface Usuario {
  id: string; // UUID
  rut: string;
  email: string;
  nombre: string;
  primer_apellido: string;
  segundo_apellido: string;
  telefono?: string;
  rol: RolTipo;
  rol_info: RolInfo;
  activo: boolean;
  email_verificado: boolean;
  fecha_creacion: string;
  ultima_conexion?: string;
}

export interface RolInfo {
  permisos: string[]; // Array de permisos en formato "recurso:accion"
  scope: UserScope;
}

export interface UserScope {
  region_id: number | null;
  programa_id: number | null;
  entidad_id: number | null;
  establecimiento_codigo: string | null;
}

export type Permiso = string; // Formato: "recurso:accion" (ej: "usuarios:leer", "contratos:crear")

// Tipos de roles disponibles
export type RolTipo =
  | 'ENCARGADO_DIRNAC'
  | 'COORDINADOR_REGIONAL'
  | 'USUARIO_REGIONAL'
  | 'ENCARGADO_ENTIDAD'
  | 'USUARIO_ENTIDAD'
  | 'ENCARGADO_ESTABLECIMIENTO'
  | 'USUARIO_ESTABLECIMIENTO';

// ============= ERROR =============

export interface ErrorResponse {
  error: string;
}
