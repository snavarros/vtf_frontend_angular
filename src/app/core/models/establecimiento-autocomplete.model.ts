/**
 * Modelo simplificado para autocomplete de establecimientos
 */
export interface EstablecimientoAutocomplete {
  codigo: string;
  nombre: string;
  rbd: string | null;
  comuna: string;
  region: string;
}
