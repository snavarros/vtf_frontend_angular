import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { map, catchError, of } from 'rxjs';

/**
 * Guard para proteger rutas que requieren cualquiera de varios permisos
 * Uso en rutas: data: { permissions: ['usuarios:leer', 'usuarios:gestionar'] }
 */
export const anyPermissionGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Obtener los permisos requeridos de la configuración de la ruta
  const requiredPermissions = route.data['permissions'] as string[];

  if (!requiredPermissions || requiredPermissions.length === 0) {
    console.error('AnyPermissionGuard: No permissions specified in route data');
    return false;
  }

  // Verificar que el usuario esté autenticado
  if (!authService.isAuthenticated()) {
    router.navigate(['/login']);
    return false;
  }

  // Si el usuario ya está cargado, verificar permisos directamente
  if (authService.currentUser()) {
    if (authService.hasAnyPermission(requiredPermissions)) {
      return true;
    }
    router.navigate(['/unauthorized']);
    return false;
  }

  // Si el usuario no está cargado aún, cargar el perfil primero
  return authService.loadUserProfile().pipe(
    map(() => {
      // Después de cargar el perfil, verificar permisos
      if (authService.hasAnyPermission(requiredPermissions)) {
        return true;
      }
      router.navigate(['/unauthorized']);
      return false;
    }),
    catchError(() => {
      // Si falla la carga del perfil, redirigir a login
      router.navigate(['/login']);
      return of(false);
    })
  );
};
