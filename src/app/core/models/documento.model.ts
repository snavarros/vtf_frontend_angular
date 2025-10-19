export interface Documento {
  id: number;
  tipo: string;
  nombre: string;
  descripcion: string | null;
  ruta_almacenamiento: string;
  fecha_subida: string;
  usuario_id: number | null;
  hash: string | null;
  version: number;
  visibilidad: 'Publico' | 'Privado' | 'Restringido';
  tipo_almacenamiento: 'DiscoDuro' | 'AzureBlobStorage' | 'GoogleDrive' | 'AWS';
  usuarios_con_acceso: number[] | null;
}

export interface CrearDocumentoRequest {
  tipo: string;
  nombre: string;
  descripcion?: string;
  ruta_almacenamiento: string;
  usuario_id?: number;
  visibilidad: 'Publico' | 'Privado' | 'Restringido';
  usuarios_con_acceso?: number[];
  tipo_almacenamiento?: 'DiscoDuro' | 'AzureBlobStorage' | 'GoogleDrive' | 'AWS';
}

export interface ActualizarDocumentoRequest {
  tipo: string;
  nombre: string;
  descripcion?: string;
  ruta_almacenamiento: string;
  usuario_id?: number;
  version: number;
  visibilidad: 'Publico' | 'Privado' | 'Restringido';
  usuarios_con_acceso?: number[];
  tipo_almacenamiento: 'DiscoDuro' | 'AzureBlobStorage' | 'GoogleDrive' | 'AWS';
}
