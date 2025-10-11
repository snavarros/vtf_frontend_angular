import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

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

  // Verificar si el usuario tiene alguno de los permisos
  if (authService.hasAnyPermission(requiredPermissions)) {
    return true;
  }

  // Si no tiene ninguno de los permisos, redirigir a página de no autorizado
  router.navigate(['/unauthorized']);
  return false;
};
