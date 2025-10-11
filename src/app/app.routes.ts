import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { anyPermissionGuard } from './core/guards/any-permission.guard';

export const routes: Routes = [
  // Ruta por defecto - redirige a dashboard si está autenticado, sino a login
  {
    path: '',
    redirectTo: '/dashboard',
    pathMatch: 'full'
  },

  // Rutas públicas (sin autenticación)
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent)
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password.component').then(m => m.ResetPasswordComponent)
  },

  // Rutas protegidas (requieren autenticación)
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [authGuard]
  },

  // Establecimientos
  {
    path: 'establecimientos',
    loadComponent: () =>
      import('./features/establecimientos/lista/lista-establecimientos.component').then(m => m.ListaEstablecimientosComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['establecimiento:leer', 'establecimiento:gestionar']
    }
  },
  {
    path: 'establecimientos/crear',
    loadComponent: () =>
      import('./features/establecimientos/crear/crear-establecimiento.component').then(m => m.CrearEstablecimientoComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['establecimiento:crear', 'establecimiento:gestionar']
    }
  },
  {
    path: 'establecimientos/editar/:codigo',
    loadComponent: () =>
      import('./features/establecimientos/editar/editar-establecimiento.component').then(m => m.EditarEstablecimientoComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['establecimiento:actualizar', 'establecimiento:gestionar']
    }
  },

  // Convenios
  {
    path: 'convenios',
    loadComponent: () =>
      import('./features/convenios/lista/lista-convenios.component').then(m => m.ListaConveniosComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['convenio:leer', 'convenio:gestionar']
    }
  },
  {
    path: 'convenios/crear',
    loadComponent: () =>
      import('./features/convenios/crear/crear-convenio.component').then(m => m.CrearConvenioComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['convenio:crear', 'convenio:gestionar']
    }
  },
  {
    path: 'convenios/editar/:id',
    loadComponent: () =>
      import('./features/convenios/editar/editar-convenio.component').then(m => m.EditarConvenioComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['convenio:actualizar', 'convenio:gestionar']
    }
  },

  {
    path: 'unauthorized',
    loadComponent: () =>
      import('./features/unauthorized/unauthorized.component').then(m => m.UnauthorizedComponent)
  },

  // Ruta 404 - wildcard debe ir al final
  {
    path: '**',
    redirectTo: '/dashboard'
  }
];
