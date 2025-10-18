import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { map, catchError, of } from 'rxjs';

/**
 * Guard para proteger rutas que requieren autenticación
 * IMPORTANTE: Valida tokens y carga el perfil del usuario si es necesario
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Verificar si el usuario está autenticado (valida ambos tokens)
  if (!authService.isAuthenticated()) {
    // Si no está autenticado, redirigir a login
    router.navigate(['/login'], {
      queryParams: { returnUrl: state.url }
    });
    return false;
  }

  // Si el usuario ya está cargado, permitir acceso
  if (authService.currentUser()) {
    return true;
  }

  // Si el usuario no está cargado aún, cargar el perfil primero
  return authService.loadUserProfile().pipe(
    map(() => true),
    catchError(() => {
      // Si falla la carga del perfil, redirigir a login
      router.navigate(['/login'], {
        queryParams: { returnUrl: state.url }
      });
      return of(false);
    })
  );
};
