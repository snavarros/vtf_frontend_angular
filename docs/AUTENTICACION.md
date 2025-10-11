# Sistema de Autenticación y Autorización - VTF Angular

Este documento describe el sistema de autenticación y autorización implementado en la aplicación Angular del Sistema VTF.

## Características Principales

### ✅ Autenticación JWT
- **Access Token**: Token de acceso con duración de 1 hora
- **Refresh Token**: Token de renovación con duración de 7 días
- **Validación automática**: Los tokens se validan antes de cualquier acción crítica
- **Renovación automática**: El access token se renueva automáticamente cuando expira

### ✅ Sistema RBAC (Role-Based Access Control)
- Control de acceso basado en permisos granulares
- Permisos en formato `recurso:accion` (ej: `usuarios:leer`, `contratos:crear`)
- Scope por región, programa, entidad o establecimiento
- Guards y directivas para proteger rutas y elementos del UI

### ✅ Validación de Tokens
**IMPORTANTE**: Antes de redirigir al login, el sistema valida tanto el access token como el refresh token para asegurar que ambos estén expirados.

## Arquitectura

```
src/app/
├── core/
│   ├── guards/
│   │   ├── auth.guard.ts              # Protege rutas autenticadas
│   │   ├── permission.guard.ts        # Protege rutas por permiso específico
│   │   └── any-permission.guard.ts    # Protege rutas por cualquiera de varios permisos
│   ├── interceptors/
│   │   └── auth.interceptor.ts        # Intercepta peticiones HTTP y maneja tokens
│   ├── models/
│   │   └── auth.model.ts              # Interfaces y tipos de autenticación
│   └── services/
│       └── auth.service.ts            # Lógica de autenticación y validación
├── shared/
│   └── directives/
│       ├── has-permission.directive.ts       # Directiva para mostrar/ocultar por permiso
│       └── has-any-permission.directive.ts   # Directiva para mostrar/ocultar por varios permisos
└── features/
    └── auth/
        ├── login/                     # Componente de login
        ├── forgot-password/           # Componente de recuperación de contraseña
        └── reset-password/            # Componente de restablecimiento de contraseña
```

## Uso

### 1. Proteger Rutas con Autenticación

```typescript
// En app.routes.ts
{
  path: 'dashboard',
  component: DashboardComponent,
  canActivate: [authGuard]
}
```

### 2. Proteger Rutas por Permiso Específico

```typescript
// En app.routes.ts
{
  path: 'admin/usuarios',
  component: UsuariosComponent,
  canActivate: [authGuard, permissionGuard],
  data: { permission: 'usuarios:leer' }
}
```

### 3. Proteger Rutas por Cualquiera de Varios Permisos

```typescript
// En app.routes.ts
{
  path: 'contratos/crear',
  component: CrearContratoComponent,
  canActivate: [authGuard, anyPermissionGuard],
  data: { permissions: ['contratos:crear', 'contratos:gestionar'] }
}
```

### 4. Mostrar/Ocultar Elementos por Permiso en Templates

```html
<!-- Mostrar botón solo si tiene permiso -->
<button *hasPermission="'usuarios:crear'" (click)="crearUsuario()">
  Crear Usuario
</button>

<!-- Mostrar sección si tiene cualquiera de varios permisos -->
<div *hasAnyPermission="['contratos:crear', 'contratos:gestionar']">
  <h2>Gestión de Contratos</h2>
  <!-- contenido -->
</div>
```

### 5. Verificar Permisos en Componentes

```typescript
import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-ejemplo',
  template: `
    @if (puedeCrearUsuarios()) {
      <button (click)="crearUsuario()">Crear Usuario</button>
    }
  `
})
export class EjemploComponent {
  private authService = inject(AuthService);

  puedeCrearUsuarios(): boolean {
    return this.authService.hasPermission('usuarios:crear');
  }

  tieneAccesoContratos(): boolean {
    return this.authService.hasAnyPermission([
      'contratos:leer',
      'contratos:crear'
    ]);
  }
}
```

### 6. Acceder al Usuario Actual

```typescript
import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-perfil',
  template: `
    @if (currentUser(); as user) {
      <h2>{{ user.nombre }} {{ user.primer_apellido }}</h2>
      <p>Rol: {{ user.rol }}</p>
      <p>Email: {{ user.email }}</p>
    }
  `
})
export class PerfilComponent {
  private authService = inject(AuthService);
  currentUser = this.authService.currentUser;
}
```

## Flujo de Autenticación

### Login
1. Usuario ingresa email y contraseña
2. Backend valida credenciales
3. Backend retorna `access_token` y `refresh_token`
4. Frontend guarda tokens en localStorage
5. Frontend carga perfil del usuario con sus permisos
6. Redirige al dashboard

### Validación de Tokens
**IMPORTANTE**: El sistema implementa validación robusta de tokens:

```typescript
// En AuthService.isAuthenticated()
1. Verifica que existan access_token y refresh_token
2. Si access_token es válido → Usuario autenticado
3. Si access_token expiró pero refresh_token es válido → Usuario autenticado
   (el interceptor renovará el access_token automáticamente)
4. Si ambos tokens expiraron → Usuario NO autenticado
```

### Renovación Automática de Tokens
1. Interceptor detecta error 401 (token expirado)
2. **Valida que el refresh_token sea válido**
3. Solicita nuevo access_token usando refresh_token
4. Si tiene éxito: reintenta la petición original con el nuevo token
5. Si falla: cierra sesión y redirige al login

### Cierre de Sesión
1. Elimina tokens de localStorage
2. Limpia estado del usuario
3. Redirige a la página de login

## Permisos Disponibles

El sistema utiliza permisos granulares en formato `recurso:accion`:

### Usuarios
- `usuarios:leer` - Ver listado y detalles de usuarios
- `usuarios:crear` - Crear nuevos usuarios
- `usuarios:actualizar` - Editar usuarios existentes
- `usuarios:eliminar` - Eliminar usuarios

### Establecimientos
- `establecimientos:leer`
- `establecimientos:crear`
- `establecimientos:actualizar`
- `establecimientos:eliminar`

### Entidades
- `entidades:leer`
- `entidades:crear`
- `entidades:actualizar`
- `entidades:eliminar`

### Convenios
- `convenios:leer`
- `convenios:crear`
- `convenios:actualizar`
- `convenios:eliminar`

### Funcionarios
- `funcionarios:leer`
- `funcionarios:crear`
- `funcionarios:actualizar`
- `funcionarios:eliminar`

### Contratos
- `contratos:leer`
- `contratos:crear`
- `contratos:actualizar`
- `contratos:eliminar`
- `contratos:gestionar` - Permiso especial para gestión completa

### Documentos
- `documentos:leer`
- `documentos:crear`
- `documentos:actualizar`
- `documentos:eliminar`

## Roles del Sistema

### ENCARGADO_DIRNAC
- Administrador nacional con acceso completo
- Scope: Todas las regiones (`region_id: null`)

### COORDINADOR_REGIONAL
- Coordinador con acceso a una región específica
- Scope: `region_id` definido

### USUARIO_REGIONAL
- Usuario con acceso de lectura a una región
- Scope: `region_id` definido

### ENCARGADO_ENTIDAD
- Usuario con acceso completo a una entidad
- Scope: `entidad_id` definido

### USUARIO_ENTIDAD
- Usuario con acceso de lectura a una entidad
- Scope: `entidad_id` definido

### ENCARGADO_ESTABLECIMIENTO
- Usuario con acceso completo a un establecimiento
- Scope: `establecimiento_codigo` definido

### USUARIO_ESTABLECIMIENTO
- Usuario con acceso de lectura a un establecimiento
- Scope: `establecimiento_codigo` definido

## Seguridad

### Características de Seguridad Implementadas
✅ **Validación de Tokens**: Verificación automática de expiración
✅ **Refresh Token**: Renovación automática sin requerir nuevo login
✅ **Rate Limiting**: Protección contra fuerza bruta (429 Too Many Requests)
✅ **HTTPS**: Usar HTTPS en producción (configurar en environment.prod.ts)
✅ **RBAC**: Control de acceso basado en roles y permisos granulares
✅ **Guards**: Protección de rutas a nivel de aplicación
✅ **Directivas**: Protección de elementos UI basada en permisos

### Mejores Prácticas
1. **Nunca guardar contraseñas en el frontend**
2. **Usar HTTPS en producción**
3. **Validar tokens antes de operaciones críticas**
4. **Limpiar tokens al cerrar sesión**
5. **No exponer tokens en logs o errores**
6. **Implementar timeout de sesión si es necesario**

## Configuración

### Variables de Entorno

```typescript
// src/environments/environment.ts (desarrollo)
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api',
  swaggerUrl: 'http://localhost:8080/swagger-ui/'
};

// src/environments/environment.prod.ts (producción)
export const environment = {
  production: true,
  apiUrl: 'https://api.vtf.gob.cl/api',
  swaggerUrl: 'https://api.vtf.gob.cl/swagger-ui/'
};
```

## Testing

### Probar el Sistema de Autenticación

1. **Login con credenciales válidas**
   - Email: usuario@example.com
   - Debe redirigir al dashboard
   - Debe cargar perfil con permisos

2. **Login con credenciales inválidas**
   - Debe mostrar mensaje de error
   - No debe guardar tokens

3. **Acceso a ruta protegida sin autenticación**
   - Debe redirigir a /login
   - Debe guardar returnUrl

4. **Renovación automática de token**
   - Esperar a que expire el access_token
   - Hacer una petición HTTP
   - Debe renovar automáticamente

5. **Cierre de sesión**
   - Click en "Cerrar sesión"
   - Debe limpiar tokens
   - Debe redirigir a /login

## Troubleshooting

### Error: "No se pudo conectar con el servidor"
- Verificar que el backend esté corriendo en http://localhost:8080
- Verificar configuración de CORS en el backend

### Error: "Token inválido, expirado o ya usado"
- El token de recuperación de contraseña solo se puede usar una vez
- Solicitar un nuevo token desde /forgot-password

### Error: "Acceso No Autorizado"
- El usuario no tiene los permisos necesarios
- Verificar permisos en la base de datos
- Verificar que el guard esté configurado correctamente

### Los tokens no se renuevan automáticamente
- Verificar que el interceptor esté registrado en app.config.ts
- Verificar que el refresh_token no haya expirado
- Revisar la consola del navegador para errores

## Mantenimiento

### Agregar un Nuevo Permiso
1. Definir el permiso en la base de datos
2. Asignarlo a los perfiles correspondientes
3. Usar el permiso en guards, directivas o código

```typescript
// En un guard
data: { permission: 'nuevo_recurso:accion' }

// En un template
<button *hasPermission="'nuevo_recurso:accion'">Acción</button>
```

### Agregar un Nuevo Rol
1. Crear el tipo en `src/app/core/models/auth.model.ts`
2. Configurar permisos en la base de datos
3. Asignar scope apropiado

## Contacto y Soporte

Para soporte o consultas sobre el sistema de autenticación, contactar al equipo de desarrollo del Sistema VTF.

---

**Última actualización**: 2025-10-10
**Versión**: 1.0.0
