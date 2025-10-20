import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export class CustomValidators {
  /**
   * Valida el formato de RUT chileno
   * Acepta formatos: 12.345.678-9, 12345678-9, 123456789
   */
  static rut(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) {
        return null; // Si está vacío, déjalo pasar (usar Validators.required por separado)
      }

      const value = control.value.toString().replace(/\./g, '').replace(/-/g, '');

      // Verificar que tenga entre 8 y 9 dígitos
      if (!/^\d{7,8}[\dkK]$/.test(value)) {
        return { rut: { message: 'RUT inválido. Formato esperado: 12.345.678-9' } };
      }

      // Validar dígito verificador
      const rut = value.slice(0, -1);
      const dv = value.slice(-1).toLowerCase();

      let suma = 0;
      let multiplo = 2;

      for (let i = rut.length - 1; i >= 0; i--) {
        suma += parseInt(rut.charAt(i)) * multiplo;
        multiplo = multiplo < 7 ? multiplo + 1 : 2;
      }

      const dvEsperado = 11 - (suma % 11);
      const dvCalculado = dvEsperado === 11 ? '0' : dvEsperado === 10 ? 'k' : dvEsperado.toString();

      if (dv !== dvCalculado) {
        return { rut: { message: 'RUT inválido. Dígito verificador incorrecto' } };
      }

      return null;
    };
  }

  /**
   * Valida el formato de teléfono celular chileno
   * Acepta formatos: +56912345678, 56912345678, 912345678
   */
  static telefonoCelular(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) {
        return null; // Si está vacío, déjalo pasar
      }

      const value = control.value.toString().replace(/\s/g, '');

      // Acepta: +56912345678, 56912345678, o 912345678
      const regex = /^(\+?56)?9\d{8}$/;

      if (!regex.test(value)) {
        return {
          telefonoCelular: {
            message: 'Teléfono inválido. Formato esperado: +56912345678 o 912345678'
          }
        };
      }

      return null;
    };
  }

  /**
   * Formatea un RUT chileno agregando puntos y guión
   * Ejemplo: 12345678-9 -> 12.345.678-9
   */
  static formatearRut(rut: string): string {
    if (!rut) return '';

    // Limpiar el RUT
    const cleaned = rut.replace(/\./g, '').replace(/-/g, '');

    if (cleaned.length < 2) return cleaned;

    // Separar cuerpo y dígito verificador
    const cuerpo = cleaned.slice(0, -1);
    const dv = cleaned.slice(-1);

    // Formatear el cuerpo con puntos
    const cuerpoFormateado = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

    return `${cuerpoFormateado}-${dv}`;
  }

  /**
   * Formatea un teléfono celular chileno
   * Ejemplo: 912345678 -> +56 9 1234 5678
   */
  static formatearTelefono(telefono: string): string {
    if (!telefono) return '';

    // Limpiar el teléfono
    let cleaned = telefono.replace(/\s/g, '').replace(/\+/g, '');

    // Remover el prefijo 56 si existe
    if (cleaned.startsWith('56')) {
      cleaned = cleaned.substring(2);
    }

    // Formatear: +56 9 1234 5678
    if (cleaned.length === 9 && cleaned.startsWith('9')) {
      return `+56 ${cleaned.substring(0, 1)} ${cleaned.substring(1, 5)} ${cleaned.substring(5)}`;
    }

    return telefono;
  }
}
