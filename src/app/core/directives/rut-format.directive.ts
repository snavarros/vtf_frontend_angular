import { Directive, HostListener, ElementRef } from '@angular/core';

/**
 * Directiva para formatear automáticamente el RUT chileno mientras se digita
 * Agrega puntos y guión automáticamente: 12.345.678-9
 *
 * Uso: <input type="text" rutFormat />
 */

//TODO: Esta generando error en la web F12

@Directive({
  selector: '[rutFormat]',
  standalone: true
})
export class RutFormatDirective {
  constructor(private el: ElementRef) {}

  @HostListener('input', ['$event'])
  onInput(event: any): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    // Guardar la posición del cursor
    const cursorPosition = input.selectionStart || 0;
    const previousLength = value.length;

    // Limpiar el valor: remover todo excepto números y K/k
    value = value.replace(/[^0-9kK]/g, '');

    // Limitar a 9 caracteres (8 dígitos + dígito verificador)
    if (value.length > 9) {
      value = value.substring(0, 9);
    }

    // Si tiene contenido, formatear
    if (value.length > 0) {
      // Separar cuerpo y dígito verificador
      let cuerpo = value.substring(0, value.length - 1);
      const dv = value.substring(value.length - 1);

      // Si el cuerpo tiene contenido, agregar puntos
      if (cuerpo.length > 0) {
        // Revertir el string para agregar puntos de derecha a izquierda
        const reversed = cuerpo.split('').reverse().join('');
        const withDots = reversed.match(/.{1,3}/g)?.join('.') || '';
        cuerpo = withDots.split('').reverse().join('');
      }

      // Construir el valor formateado
      if (value.length === 1) {
        // Si solo hay un carácter, no formatear aún
        value = value;
      } else if (value.length <= 2) {
        // Con 2 caracteres o menos, no agregar guión todavía
        value = cuerpo + dv;
      } else {
        // Con 3 o más caracteres, agregar guión antes del dígito verificador
        value = cuerpo + (dv ? '-' + dv : '');
      }
    }

    // Actualizar el valor del input
    input.value = value;

    // Calcular la nueva posición del cursor
    const newLength = value.length;
    const diff = newLength - previousLength;
    let newCursorPosition = cursorPosition + diff;

    // Ajustar la posición del cursor si se insertaron caracteres de formato
    if (diff > 0 && (value[cursorPosition - 1] === '.' || value[cursorPosition - 1] === '-')) {
      newCursorPosition++;
    }

    // Restaurar la posición del cursor
    input.setSelectionRange(newCursorPosition, newCursorPosition);

    // Disparar el evento input para que Angular detecte el cambio
    input.dispatchEvent(new Event('input'));
  }

  @HostListener('paste', ['$event'])
  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const pastedText = event.clipboardData?.getData('text') || '';

    // Limpiar el texto pegado
    let cleaned = pastedText.replace(/[^0-9kK]/g, '');

    // Limitar a 9 caracteres
    if (cleaned.length > 9) {
      cleaned = cleaned.substring(0, 9);
    }

    // Insertar el texto limpio y dejar que el evento input lo formatee
    const input = this.el.nativeElement;
    input.value = cleaned;
    input.dispatchEvent(new Event('input'));
  }
}
