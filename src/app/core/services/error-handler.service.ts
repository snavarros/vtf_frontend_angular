import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

/**
 * Servicio centralizado para el manejo de errores HTTP
 * Convierte errores HTTP en mensajes amigables para el usuario
 */
@Injectable({
  providedIn: 'root'
})
export class ErrorHandlerService {
  /**
   * Maneja un error HTTP y retorna un mensaje amigable
   * @param error Error HTTP recibido
   * @returns Mensaje de error para mostrar al usuario
   */
  handleError(error: HttpErrorResponse): string {
    // Error de conexión (sin respuesta del servidor)
    if (error.status === 0) {
      return 'Error de conexión con el servidor';
    }

    // Si el backend envió un mensaje de error específico, usarlo
    if (error.error?.error) {
      return error.error.error;
    }

    // Mapeo de códigos de estado HTTP a mensajes
    switch (error.status) {
      case 400:
        return 'Datos inválidos';

      case 401:
        return 'No autorizado';

      case 403:
        return 'Acceso denegado';

      case 404:
        return 'No encontrado';

      case 409:
        return 'El recurso ya existe';

      case 410:
        return 'Recurso no disponible';

      case 429:
        return 'Demasiadas solicitudes. Intenta más tarde';

      case 500:
        return 'Error interno del servidor';

      case 502:
        return 'Servidor no disponible';

      case 503:
        return 'Servicio temporalmente no disponible';

      default:
        return 'Error desconocido';
    }
  }

  /**
   * Determina si un error es de autenticación
   * @param error Error HTTP recibido
   * @returns true si es error 401
   */
  isAuthenticationError(error: HttpErrorResponse): boolean {
    return error.status === 401;
  }

  /**
   * Determina si un error es de autorización (permisos)
   * @param error Error HTTP recibido
   * @returns true si es error 403
   */
  isAuthorizationError(error: HttpErrorResponse): boolean {
    return error.status === 403;
  }

  /**
   * Determina si un error es de rate limiting
   * @param error Error HTTP recibido
   * @returns true si es error 429
   */
  isRateLimitError(error: HttpErrorResponse): boolean {
    return error.status === 429;
  }

  /**
   * Determina si un error es de validación
   * @param error Error HTTP recibido
   * @returns true si es error 400
   */
  isValidationError(error: HttpErrorResponse): boolean {
    return error.status === 400;
  }

  /**
   * Determina si un error es del servidor
   * @param error Error HTTP recibido
   * @returns true si es error 5xx
   */
  isServerError(error: HttpErrorResponse): boolean {
    return error.status >= 500 && error.status < 600;
  }

  /**
   * Obtiene errores de validación específicos de campos
   * Útil para formularios cuando el backend envía errores por campo
   * @param error Error HTTP recibido
   * @returns Objeto con errores por campo o null
   */
  getFieldErrors(error: HttpErrorResponse): Record<string, string> | null {
    if (error.status === 400 && error.error?.errors) {
      return error.error.errors;
    }
    return null;
  }
}
