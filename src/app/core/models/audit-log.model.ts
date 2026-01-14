export type AccionAuditoria = 'CREATE' | 'UPDATE' | 'DELETE';

export interface Cambios {
  anterior?: any;
  nuevo: any;
}

export interface AuditLog {
  id: string;
  tabla: string;
  registro_id: string;
  accion: AccionAuditoria;
  usuario_id: string;
  usuario_email: string;
  cambios: Cambios;
  metadata?: any;
  timestamp: string;
}
