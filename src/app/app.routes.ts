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
  {
    path: 'perfil',
    loadComponent: () =>
      import('./features/perfil/perfil.component').then(m => m.PerfilComponent),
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
      permissions: ['establecimiento:editar', 'establecimiento:gestionar']
    }
  },
  {
    path: 'establecimientos/:codigo/grupos',
    loadComponent: () =>
      import('./features/establecimientos/grupos/grupos-establecimiento.component').then(m => m.GruposEstablecimientoComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['establecimiento:leer', 'establecimiento:gestionar']
    }
  },
  {
    path: 'grupos/:id',
    loadComponent: () =>
      import('./features/establecimientos/grupos/detalle-grupo.component').then(m => m.DetalleGrupoComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['grupo:leer', 'grupo:gestionar', 'establecimiento:leer', 'establecimiento:gestionar']
    }
  },
  {
    path: 'grupos/:id/editar',
    loadComponent: () =>
      import('./features/establecimientos/grupos/editar-grupo.component').then(m => m.EditarGrupoComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['grupo:editar', 'grupo:gestionar', 'establecimiento:gestionar']
    }
  },
  {
    path: 'establecimientos/:codigo/funcionarios',
    loadComponent: () =>
      import('./features/establecimientos/funcionarios/funcionarios-establecimiento.component').then(m => m.FuncionariosEstablecimientoComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['establecimiento:leer', 'establecimiento:gestionar']
    }
  },
  {
    path: 'establecimientos/:codigo/documentos',
    loadComponent: () =>
      import('./features/establecimientos/documentos/documentos-establecimiento.component').then(m => m.DocumentosEstablecimientoComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['establecimiento:leer', 'establecimiento:gestionar']
    }
  },
  {
    path: 'establecimientos/:codigo/agregar-documento',
    loadComponent: () =>
      import('./features/establecimientos/agregar-documento/agregar-documento-establecimiento.component').then(m => m.AgregarDocumentoEstablecimientoComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['documentacion:crear', 'documentacion:gestionar']
    }
  },
  {
    path: 'establecimientos/:codigo',
    loadComponent: () =>
      import('./features/establecimientos/detalle/detalle-establecimiento.component').then(m => m.DetalleEstablecimientoComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['establecimiento:leer', 'establecimiento:gestionar']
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
      permissions: ['convenio:editar', 'convenio:gestionar']
    }
  },
  {
    path: 'convenios/:id/agregar-documento',
    loadComponent: () =>
      import('./features/convenios/agregar-documento/agregar-documento-convenio.component').then(m => m.AgregarDocumentoConvenioComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['documentacion:crear', 'documentacion:gestionar']
    }
  },
  {
    path: 'convenios/:id/documentos',
    loadComponent: () =>
      import('./features/convenios/documentos/documentos-convenio.component').then(m => m.DocumentosConvenioComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['convenio:leer', 'convenio:gestionar']
    }
  },
  {
    path: 'convenios/:id',
    loadComponent: () =>
      import('./features/convenios/detalle/detalle-convenios.component').then(m => m.DetalleConvenioComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['convenio:leer', 'convenio:gestionar']
    }
  },

  // Entidades
  {
    path: 'entidades',
    loadComponent: () =>
      import('./features/entidades/lista/lista-entidades.component').then(m => m.ListaEntidadesComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['entidad:leer', 'entidad:gestionar']
    }
  },
  {
    path: 'entidades/crear',
    loadComponent: () =>
      import('./features/entidades/crear/crear-entidad.component').then(m => m.CrearEntidadComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['entidad:crear', 'entidad:gestionar']
    }
  },
  {
    path: 'entidades/detalle/:id',
    loadComponent: () =>
      import('./features/entidades/detalle/detalle-entidad.component').then(m => m.DetalleEntidadComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['entidad:leer', 'entidad:gestionar']
    }
  },
  {
    path: 'entidades/editar/:id',
    loadComponent: () =>
      import('./features/entidades/editar/editar-entidad.component').then(m => m.EditarEntidadComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['entidad:editar', 'entidad:gestionar']
    }
  },

  // Entidades Regionales
  {
    path: 'entidades-regionales',
    loadComponent: () =>
      import('./features/entidades-regionales/lista/lista-entidades-regionales.component').then(m => m.ListaEntidadesRegionalesComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['entidad:leer', 'entidad:gestionar']
    }
  },
  {
    path: 'entidades-regionales/crear',
    loadComponent: () =>
      import('./features/entidades-regionales/crear/crear-entidad-regional.component').then(m => m.CrearEntidadRegionalComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['entidad:crear', 'entidad:gestionar']
    }
  },
  {
    path: 'entidades-regionales/editar/:id',
    loadComponent: () =>
      import('./features/entidades-regionales/editar/editar-entidad-regional.component').then(m => m.EditarEntidadRegionalComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['entidad:editar', 'entidad:gestionar']
    }
  },
  {
    path: 'entidades-regionales/:id/documentos',
    loadComponent: () =>
      import('./features/entidades-regionales/documentos/documentos-entidad-regional.component').then(m => m.DocumentosEntidadRegionalComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['documentacion:leer', 'documentacion:gestionar']
    }
  },
  {
    path: 'entidades-regionales/:id/agregar-documento',
    loadComponent: () =>
      import('./features/entidades-regionales/agregar-documento/agregar-documento-entidad-regional.component').then(m => m.AgregarDocumentoEntidadRegionalComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['documentacion:crear', 'documentacion:gestionar']
    }
  },
  {
    path: 'entidades-regionales/:id',
    loadComponent: () =>
      import('./features/entidades-regionales/detalle/detalle-entidad-regional.component').then(m => m.DetalleEntidadRegionalComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['entidad:leer', 'entidad:gestionar']
    }
  },

  // Funcionarios
  {
    path: 'funcionarios',
    loadComponent: () =>
      import('./features/funcionarios/lista/lista-funcionarios.component').then(m => m.ListaFuncionariosComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['funcionario:leer', 'funcionario:gestionar']
    }
  },
  {
    path: 'funcionarios/crear',
    loadComponent: () =>
      import('./features/funcionarios/crear/crear-funcionario.component').then(m => m.CrearFuncionarioComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['funcionario:crear', 'funcionario:gestionar']
    }
  },
  {
    path: 'funcionarios/editar/:id',
    loadComponent: () =>
      import('./features/funcionarios/editar/editar-funcionario.component').then(m => m.EditarFuncionarioComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['funcionario:editar', 'funcionario:gestionar']
    }
  },
  {
    path: 'funcionarios/:id',
    loadComponent: () =>
      import('./features/funcionarios/detalle/detalle-funcionario.component').then(m => m.DetalleFuncionarioComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['funcionario:leer', 'funcionario:gestionar']
    }
  },

  // Formación Inicial
  {
    path: 'formacion-inicial',
    loadComponent: () =>
      import('./features/formacion-inicial/lista/lista-formacion-inicial.component').then(m => m.ListaFormacionInicialComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['formacion_inicial:leer', 'formacion_inicial:gestionar']
    }
  },
  {
    path: 'formacion-inicial/crear',
    loadComponent: () =>
      import('./features/formacion-inicial/crear/crear-formacion-inicial.component').then(m => m.CrearFormacionInicialComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['formacion_inicial:crear', 'formacion_inicial:gestionar']
    }
  },
  {
    path: 'formacion-inicial/editar/:id',
    loadComponent: () =>
      import('./features/formacion-inicial/editar/editar-formacion-inicial.component').then(m => m.EditarFormacionInicialComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['formacion_inicial:editar', 'formacion_inicial:gestionar']
    }
  },
  {
    path: 'formacion-inicial/:id/documentos',
    loadComponent: () =>
      import('./features/formacion-inicial/documentos/documentos-formacion-inicial.component').then(m => m.DocumentosFormacionInicialComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['documentacion:leer', 'documentacion:gestionar']
    }
  },
  {
    path: 'formacion-inicial/:id/agregar-documento',
    loadComponent: () =>
      import('./features/formacion-inicial/agregar-documento/agregar-documento-formacion-inicial.component').then(m => m.AgregarDocumentoFormacionInicialComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['documentacion:crear', 'documentacion:gestionar']
    }
  },
  {
    path: 'formacion-inicial/detalle/:id',
    loadComponent: () =>
      import('./features/formacion-inicial/detalle/detalle-formacion-inicial.component').then(m => m.DetalleFormacionInicialComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['formacion_inicial:leer', 'formacion_inicial:gestionar']
    }
  },

  // Datos Laborales
  {
    path: 'datos-laborales',
    loadComponent: () =>
      import('./features/datos-laborales/lista/lista-datos-laborales.component').then(m => m.ListaDatosLaboralesComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['datos_laborales:leer', 'datos_laborales:gestionar']
    }
  },
  {
    path: 'datos-laborales/crear',
    loadComponent: () =>
      import('./features/datos-laborales/crear/crear-datos-laborales.component').then(m => m.CrearDatosLaboralesComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['datos_laborales:crear', 'datos_laborales:gestionar']
    }
  },
  {
    path: 'datos-laborales/editar/:id',
    loadComponent: () =>
      import('./features/datos-laborales/editar/editar-datos-laborales.component').then(m => m.EditarDatosLaboralesComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['datos_laborales:editar', 'datos_laborales:gestionar']
    }
  },
  {
    path: 'datos-laborales/detalle/:id',
    loadComponent: () =>
      import('./features/datos-laborales/detalle/detalle-datos-laborales.component').then(m => m.DetalleDatosLaboralesComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['datos_laborales:leer', 'datos_laborales:gestionar']
    }
  },

  // Reconocimiento Oficial
  {
    path: 'reconocimiento-oficial',
    loadComponent: () =>
      import('./features/reconocimiento-oficial/lista/lista-reconocimiento-oficial.component').then(m => m.ListaReconocimientoOficialComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['reconocimiento_oficial:leer', 'reconocimiento_oficial:gestionar']
    }
  },
  {
    path: 'reconocimiento-oficial/crear',
    loadComponent: () =>
      import('./features/reconocimiento-oficial/crear/crear-reconocimiento-oficial.component').then(m => m.CrearReconocimientoOficialComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['reconocimiento_oficial:crear', 'reconocimiento_oficial:gestionar']
    }
  },
  {
    path: 'reconocimiento-oficial/:id/documentos',
    loadComponent: () =>
      import('./features/reconocimiento-oficial/documentos/documentos-reconocimiento-oficial.component').then(m => m.DocumentosReconocimientoOficialComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['documentacion:leer', 'documentacion:gestionar']
    }
  },
  {
    path: 'reconocimiento-oficial/:id/agregar-documento',
    loadComponent: () =>
      import('./features/reconocimiento-oficial/agregar-documento/agregar-documento-reconocimiento-oficial.component').then(m => m.AgregarDocumentoReconocimientoOficialComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['documentacion:crear', 'documentacion:gestionar']
    }
  },
  {
    path: 'reconocimiento-oficial/detalle/:id',
    loadComponent: () =>
      import('./features/reconocimiento-oficial/detalle/detalle-reconocimiento-oficial.component').then(m => m.DetalleReconocimientoOficialComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['reconocimiento_oficial:leer', 'reconocimiento_oficial:gestionar']
    }
  },

  // Estado Transitorio Establecimiento
  {
    path: 'estado-transitorio-establecimiento',
    loadComponent: () =>
      import('./features/estado-transitorio-establecimiento/lista/lista-estado-transitorio.component').then(m => m.ListaEstadoTransitorioComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['estado_transitorio:leer', 'estado_transitorio:gestionar']
    }
  },
  {
    path: 'estado-transitorio-establecimiento/crear',
    loadComponent: () =>
      import('./features/estado-transitorio-establecimiento/crear/crear-estado-transitorio.component').then(m => m.CrearEstadoTransitorioComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['estado_transitorio:crear', 'estado_transitorio:gestionar']
    }
  },
  {
    path: 'estado-transitorio-establecimiento/editar/:id',
    loadComponent: () =>
      import('./features/estado-transitorio-establecimiento/editar/editar-estado-transitorio.component').then(m => m.EditarEstadoTransitorioComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['estado_transitorio:editar', 'estado_transitorio:gestionar']
    }
  },
  {
    path: 'estado-transitorio-establecimiento/:id',
    loadComponent: () =>
      import('./features/estado-transitorio-establecimiento/detalle/detalle-estado-transitorio.component').then(m => m.DetalleEstadoTransitorioComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['estado_transitorio:leer', 'estado_transitorio:gestionar']
    }
  },

  // Contratos
  {
    path: 'contratos',
    loadComponent: () =>
      import('./features/contratos/lista/lista-contratos.component').then(m => m.ListaContratosComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['contrato:leer', 'contrato:gestionar']
    }
  },
  {
    path: 'contratos/crear',
    loadComponent: () =>
      import('./features/contratos/crear/crear-contrato.component').then(m => m.CrearContratoComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['contrato:crear', 'contrato:gestionar']
    }
  },
  {
    path: 'contratos/editar/:id',
    loadComponent: () =>
      import('./features/contratos/editar/editar-contrato.component').then(m => m.EditarContratoComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['contrato:editar', 'contrato:gestionar']
    }
  },
  {
    path: 'contratos/:id/documentos',
    loadComponent: () =>
      import('./features/contratos/documentos/documentos-contrato.component').then(m => m.DocumentosContratoComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['documentacion:leer', 'documentacion:gestionar']
    }
  },
  {
    path: 'contratos/:id/agregar-documento',
    loadComponent: () =>
      import('./features/contratos/agregar-documento/agregar-documento-contrato.component').then(m => m.AgregarDocumentoContratoComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['documentacion:crear', 'documentacion:gestionar']
    }
  },
  {
    path: 'contratos/:id',
    loadComponent: () =>
      import('./features/contratos/detalle/detalle-contrato.component').then(m => m.DetalleContratoComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['contrato:leer', 'contrato:gestionar']
    }
  },

  // Usuarios
  {
    path: 'usuarios',
    loadComponent: () =>
      import('./features/usuarios/lista/lista-usuarios.component').then(m => m.ListaUsuariosComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['usuario:leer', 'usuario:gestionar']
    }
  },
  {
    path: 'usuarios/crear',
    loadComponent: () =>
      import('./features/usuarios/crear/crear-usuario.component').then(m => m.CrearUsuarioComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['usuario:crear', 'usuario:gestionar']
    }
  },
  {
    path: 'usuarios/editar/:id',
    loadComponent: () =>
      import('./features/usuarios/editar/editar-usuario.component').then(m => m.EditarUsuarioComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['usuario:editar', 'usuario:gestionar']
    }
  },
  {
    path: 'usuarios/:id',
    loadComponent: () =>
      import('./features/usuarios/detalle/detalle-usuario.component').then(m => m.DetalleUsuarioComponent),
    canActivate: [authGuard, anyPermissionGuard],
    data: {
      permissions: ['usuario:leer', 'usuario:gestionar']
    }
  },

  {
    path: 'unauthorized',
    loadComponent: () =>
      import('./features/unauthorized/unauthorized.component').then(m => m.UnauthorizedComponent)
  },

  // Reportes
  {
    path: 'reportes',
    loadComponent: () =>
      import('./features/reportes/reportes.component').then(m => m.ReportesComponent),
    canActivate: [authGuard]
  },

  // Ruta 404 - wildcard debe ir al final
  {
    path: '**',
    redirectTo: '/dashboard'
  }
];
