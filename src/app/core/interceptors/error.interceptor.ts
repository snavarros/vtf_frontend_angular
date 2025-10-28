import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { NotificationService } from '../services/notification.service';

/**
 * Interceptor para manejo global de errores HTTP
 * Muestra notificaciones al usuario con los mensajes del backend
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notificationService = inject(NotificationService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // No mostrar notificaciones para errores 401 (se manejan en auth interceptor)
      if (error.status === 401) {
        return throwError(() => error);
      }

      // Extraer mensaje del backend
      let errorMessage = 'Ha ocurrido un error inesperado';
      let errorTitle = 'Error';

      if (error.error) {
        // Intentar extraer el mensaje del error del backend
        if (typeof error.error === 'string') {
          errorMessage = error.error;
        } else if (error.error.message) {
          errorMessage = error.error.message;
        } else if (error.error.detail) {
          errorMessage = error.error.detail;
        } else if (error.error.error) {
          errorMessage = error.error.error;
        }
      }

      // Determinar el título según el código de estado
      switch (error.status) {
        case 0:
          errorTitle = 'Error de Conexión';
          errorMessage = 'No se pudo conectar con el servidor. Verifica tu conexión a internet.';
          break;
        case 400:
          errorTitle = 'Solicitud Inválida';
          break;
        case 403:
          errorTitle = 'Acceso Denegado';
          errorMessage = errorMessage || 'No tienes permisos para realizar esta acción.';
          break;
        case 404:
          errorTitle = 'No Encontrado';
          errorMessage = errorMessage || 'El recurso solicitado no fue encontrado.';
          break;
        case 409:
          errorTitle = 'Conflicto';
          break;
        case 422:
          errorTitle = 'Error de Validación';
          break;
        case 500:
          errorTitle = 'Error del Servidor';
          errorMessage = errorMessage || 'Ha ocurrido un error en el servidor. Intenta nuevamente más tarde.';
          break;
        case 503:
          errorTitle = 'Servicio No Disponible';
          errorMessage = 'El servicio no está disponible temporalmente. Intenta nuevamente más tarde.';
          break;
      }

      // Mostrar notificación de error
      notificationService.error(errorTitle, errorMessage);

      // Propagar el error para que los componentes puedan manejarlo si es necesario
      return throwError(() => error);
    })
  );
};
