import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Guard para proteger rutas que requieren un permiso específico
 * Uso en rutas: data: { permission: 'usuarios:leer' }
 */
export const permissionGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Obtener el permiso requerido de la configuración de la ruta
  const requiredPermission = route.data['permission'] as string;

  if (!requiredPermission) {
    console.error('PermissionGuard: No permission specified in route data');
    return false;
  }

  // Verificar que el usuario esté autenticado
  if (!authService.isAuthenticated()) {
    router.navigate(['/login']);
    return false;
  }

  // Verificar si el usuario tiene el permiso
  if (authService.hasPermission(requiredPermission)) {
    return true;
  }

  // Si no tiene permiso, redirigir a página de no autorizado
  router.navigate(['/unauthorized']);
  return false;
};
