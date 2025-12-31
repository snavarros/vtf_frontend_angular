import { HttpInterceptorFn, HttpErrorResponse, HttpRequest, HttpHandlerFn, HttpEvent, HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError, BehaviorSubject, filter, take, Observable, tap } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { LoginResponse } from '../models/auth.model';
import { NotificationService } from '../services/notification.service';

/**
 * Interceptor de autenticación que:
 * 1. Agrega el access token a todas las peticiones
 * 2. Maneja errores 401 (token expirado)
 * 3. Intenta renovar el token automáticamente usando refresh token
 * 4. IMPORTANTE: Valida el refresh token antes de intentar renovar
 *
 * NOTA: Este interceptor NO inyecta AuthService para evitar dependencia circular.
 * En su lugar, accede directamente a localStorage y hace las peticiones HTTP.
 */

let isRefreshing = false;
const refreshTokenSubject = new BehaviorSubject<string | null>(null);

/**
 * Obtener access token desde localStorage
 */
function getAccessToken(): string | null {
  return localStorage.getItem('access_token');
}

/**
 * Obtener refresh token desde localStorage
 */
function getRefreshToken(): string | null {
  return localStorage.getItem('refresh_token');
}

/**
 * Verificar si un token JWT ha expirado
 */
function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (!payload.exp) {
      return true;
    }
    const currentTime = Math.floor(Date.now() / 1000);
    return payload.exp < currentTime;
  } catch (error) {
    return true;
  }
}

/**
 * Limpiar autenticación y redirigir a login
 */
function clearAuthAndRedirect(router: Router, notificationService?: NotificationService): void {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');

  if (notificationService) {
    notificationService.warning('Sesión Expirada', 'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.');
    // Cerrar todas las notificaciones antes de redirigir
    setTimeout(() => {
      notificationService.clear();
      router.navigate(['/login']);
    }, 1500);
  } else {
    router.navigate(['/login']);
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Obtener el access token directamente desde localStorage
  const token = getAccessToken();

  // Clonar la petición y agregar el token si existe
  let authReq = req;
  if (token) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  // Continuar con la petición y manejar errores
  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      // Si es error 401 y no es la petición de refresh/login, intentar renovar token
      if (error.status === 401 && !req.url.includes('/auth/refresh') && !req.url.includes('/auth/login')) {
        const router = inject(Router);
        return handle401Error(authReq, next, router);
      }

      // Para otros errores, simplemente propagarlos
      return throwError(() => error);
    })
  );
};

/**
 * Maneja errores 401 intentando renovar el access token
 * IMPORTANTE: Valida el refresh token antes de intentar renovar
 */
function handle401Error(req: HttpRequest<unknown>, next: HttpHandlerFn, router: Router): Observable<HttpEvent<unknown>> {
  const notificationService = inject(NotificationService);

  if (!isRefreshing) {
    isRefreshing = true;
    refreshTokenSubject.next(null);

    // Verificar que el refresh token sea válido antes de intentar renovar
    const refreshToken = getRefreshToken();
    if (!refreshToken || isTokenExpired(refreshToken)) {
      isRefreshing = false;
      clearAuthAndRedirect(router, notificationService);
      return throwError(() => new Error('No refresh token available'));
    }

    // Hacer la petición de refresh directamente sin usar AuthService
    const http = inject(HttpClient);
    const refreshUrl = `${environment.apiUrl}/auth/refresh`;

    return http.post<LoginResponse>(refreshUrl, { refresh_token: refreshToken }).pipe(
      tap((response) => {
        // Guardar los nuevos tokens
        localStorage.setItem('access_token', response.access_token);
        localStorage.setItem('refresh_token', response.refresh_token);
      }),
      switchMap((response) => {
        isRefreshing = false;
        refreshTokenSubject.next(response.access_token);

        // Reintentar la petición original con el nuevo token
        const newAuthReq = req.clone({
          setHeaders: {
            Authorization: `Bearer ${response.access_token}`
          }
        });
        return next(newAuthReq);
      }),
      catchError((error) => {
        isRefreshing = false;
        // Si falla el refresh, cerrar sesión y redirigir a login
        clearAuthAndRedirect(router, notificationService);
        return throwError(() => error);
      })
    );
  } else {
    // Si ya se está renovando el token, esperar a que termine
    return refreshTokenSubject.pipe(
      filter(token => token !== null),
      take(1),
      switchMap(token => {
        const newAuthReq = req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`
          }
        });
        return next(newAuthReq);
      })
    );
  }
}
