# Validación del Flujo de Refresh Token

Este documento valida que el sistema implementa correctamente la renovación automática del access token cuando expira.

## ✅ Flujo de Renovación Automática Implementado

### 1. **Inicialización de la Aplicación** (`AuthService.initializeAuth()`)

**Ubicación**: `src/app/core/services/auth.service.ts:35-58`

```typescript
private initializeAuth(): void {
  const accessToken = this.getAccessToken();
  const refreshToken = this.getRefreshToken();

  // Si no hay tokens, no hay nada que hacer
  if (!accessToken || !refreshToken) {
    return;
  }

  // Validar access token
  if (!this.isTokenExpired(accessToken)) {
    // Access token válido, cargar perfil
    this.loadUserProfile().subscribe();
  } else if (!this.isTokenExpired(refreshToken)) {
    // Access token expirado pero refresh token válido, intentar renovar
    this.refreshToken().subscribe({
      next: () => this.loadUserProfile().subscribe(),
      error: () => this.clearAuth()
    });
  } else {
    // Ambos tokens expirados, limpiar autenticación
    this.clearAuth();
  }
}
```

**Comportamiento**:
- ✅ Al cargar la app, verifica si hay tokens
- ✅ Si access token es válido → carga perfil del usuario
- ✅ Si access token expiró pero refresh token válido → **RENUEVA automáticamente**
- ✅ Si ambos expiraron → limpia sesión

---

### 2. **Validación en AuthGuard** (`AuthService.isAuthenticated()`)

**Ubicación**: `src/app/core/services/auth.service.ts:126-143`

```typescript
isAuthenticated(): boolean {
  const accessToken = this.getAccessToken();
  const refreshToken = this.getRefreshToken();

  // Si no hay tokens, no está autenticado
  if (!accessToken || !refreshToken) {
    return false;
  }

  // Si el access token es válido, está autenticado
  if (!this.isTokenExpired(accessToken)) {
    return true;
  }

  // Si el access token expiró pero el refresh token es válido, aún está autenticado
  // (el interceptor se encargará de renovar el access token)
  return !this.isTokenExpired(refreshToken);
}
```

**Comportamiento**:
- ✅ Si access token válido → Usuario autenticado
- ✅ Si access token expiró pero refresh token válido → **Usuario SIGUE autenticado**
- ✅ El interceptor renovará el token en la próxima petición HTTP
- ✅ Solo desautentica si AMBOS tokens expiraron

---

### 3. **Interceptor HTTP** (`authInterceptor`)

**Ubicación**: `src/app/core/interceptors/auth.interceptor.ts:61-88`

#### Paso 1: Agregar token a la petición

```typescript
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
```

**Comportamiento**:
- ✅ Agrega el access token a TODAS las peticiones HTTP
- ✅ Si recibe error **401 (Unauthorized)** → llama a `handle401Error`
- ✅ Evita renovar en peticiones de `/auth/refresh` y `/auth/login` (previene loops infinitos)

---

#### Paso 2: Manejar error 401 y renovar token

**Ubicación**: `src/app/core/interceptors/auth.interceptor.ts:94-151`

```typescript
function handle401Error(req: HttpRequest<unknown>, next: HttpHandlerFn, router: Router): Observable<HttpEvent<unknown>> {
  if (!isRefreshing) {
    isRefreshing = true;
    refreshTokenSubject.next(null);

    // Verificar que el refresh token sea válido antes de intentar renovar
    const refreshToken = getRefreshToken();
    if (!refreshToken || isTokenExpired(refreshToken)) {
      isRefreshing = false;
      clearAuthAndRedirect(router);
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
        clearAuthAndRedirect(router);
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
```

**Comportamiento**:
1. ✅ **Valida el refresh token** antes de intentar renovar
2. ✅ Si refresh token expiró → limpia sesión y redirige a login
3. ✅ Si refresh token válido → **hace petición a `/auth/refresh`**
4. ✅ **Guarda los nuevos tokens** en localStorage
5. ✅ **Reintenta la petición original** con el nuevo access token
6. ✅ Si hay múltiples peticiones simultáneas esperando renovación → **las sincroniza** usando `BehaviorSubject`
7. ✅ Si falla el refresh → limpia sesión y redirige a login

---

## 📋 Escenarios de Validación

### Escenario 1: Usuario con access token válido
**Situación**: Access token no ha expirado
**Comportamiento esperado**:
- ✅ Usuario puede navegar sin problemas
- ✅ Todas las peticiones HTTP incluyen el access token
- ✅ No se intenta renovar el token

---

### Escenario 2: Access token expirado, refresh token válido (navegación)
**Situación**: Usuario navega a una ruta protegida con access token expirado
**Comportamiento esperado**:
1. ✅ `authGuard` llama a `isAuthenticated()`
2. ✅ `isAuthenticated()` detecta que access token expiró pero refresh token es válido
3. ✅ **Retorna `true`** (usuario sigue autenticado)
4. ✅ Permite el acceso a la ruta
5. ✅ En la próxima petición HTTP, el interceptor renovará el token automáticamente

---

### Escenario 3: Access token expirado, refresh token válido (petición HTTP)
**Situación**: Se hace una petición HTTP con access token expirado
**Comportamiento esperado**:
1. ✅ Interceptor agrega access token expirado a la petición
2. ✅ Backend retorna error **401 Unauthorized**
3. ✅ Interceptor detecta el 401
4. ✅ Verifica que refresh token sea válido
5. ✅ **Hace petición a `/auth/refresh`** con refresh token
6. ✅ Backend retorna nuevos access_token y refresh_token
7. ✅ **Guarda los nuevos tokens** en localStorage
8. ✅ **Reintenta la petición original** con el nuevo access token
9. ✅ **Usuario no se da cuenta** de la renovación (transparente)

---

### Escenario 4: Ambos tokens expirados
**Situación**: Access token y refresh token expirados
**Comportamiento esperado**:
1. ✅ `isAuthenticated()` retorna `false`
2. ✅ `authGuard` redirige a `/login`
3. ✅ Si se intenta una petición HTTP, el interceptor:
   - Detecta que refresh token expiró
   - Limpia localStorage
   - Redirige a `/login`
   - **NO intenta renovar** (evita peticiones innecesarias)

---

### Escenario 5: Múltiples peticiones simultáneas con token expirado
**Situación**: Se hacen varias peticiones HTTP al mismo tiempo con access token expirado
**Comportamiento esperado**:
1. ✅ Primera petición detecta 401 y comienza renovación
2. ✅ `isRefreshing = true` evita que otras peticiones inicien renovaciones duplicadas
3. ✅ Peticiones adicionales **esperan** usando `refreshTokenSubject`
4. ✅ Cuando llegan los nuevos tokens, todas las peticiones se reintentan con el nuevo access token
5. ✅ **Solo se hace UNA petición de refresh**, no múltiples

---

## 🔍 Validación de Código

### ✅ Validación de Tokens JWT

**Función**: `isTokenExpired(token: string)`

**Ubicación**:
- `auth.service.ts:181-198`
- `auth.interceptor.ts:39-50`

```typescript
private isTokenExpired(token: string): boolean {
  try {
    // Decodificar el payload del JWT
    const payload = JSON.parse(atob(token.split('.')[1]));

    // Verificar si tiene campo 'exp'
    if (!payload.exp) {
      return true;
    }

    // Comparar con el tiempo actual (exp está en segundos, Date.now() en milisegundos)
    const currentTime = Math.floor(Date.now() / 1000);
    return payload.exp < currentTime;
  } catch (error) {
    // Si hay error al decodificar, considerar el token como expirado
    return true;
  }
}
```

**Comportamiento**:
- ✅ Decodifica el JWT (formato Base64)
- ✅ Extrae el campo `exp` (expiración en timestamp Unix)
- ✅ Compara con el tiempo actual
- ✅ Si hay error, considera el token expirado (seguridad)

---

## 🎯 Conclusión

El sistema **SÍ implementa correctamente** la renovación automática del access token:

✅ **Validación en inicialización**: Al cargar la app, verifica y renueva si es necesario

✅ **Validación en guards**: `isAuthenticated()` valida ambos tokens antes de denegar acceso

✅ **Renovación automática en HTTP**: El interceptor detecta errores 401 y renueva transparentemente

✅ **Evita renovaciones duplicadas**: Usa `BehaviorSubject` para sincronizar múltiples peticiones

✅ **Validación robusta**: Verifica expiración de tokens antes de cada operación

✅ **Seguridad**: Solo redirige a login cuando AMBOS tokens expiraron

✅ **Sin dependencia circular**: El interceptor NO inyecta `AuthService`

---

## 📝 Recomendaciones de Testing

Para probar el flujo en un entorno real:

1. **Login con credenciales válidas**
2. **Esperar 1 hora** (o modificar el tiempo de expiración del access token en el backend)
3. **Hacer cualquier petición HTTP** (navegar a una página, etc.)
4. **Observar en la consola del navegador**:
   - Debe aparecer una petición a `/auth/refresh`
   - Debe reintentar la petición original
   - **NO debe redirigir a login**
5. **Verificar localStorage**:
   - `access_token` debe tener un nuevo valor
   - `refresh_token` puede cambiar o no (depende del backend)

**Cómo simular token expirado manualmente**:
```javascript
// En la consola del navegador
localStorage.setItem('access_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjE2MDAwMDAwMDB9.xxx');
// Este token tiene exp: 1600000000 (expirado en septiembre 2020)
// Luego hacer cualquier petición HTTP
```

---

**Última actualización**: 2025-10-11
**Versión validada**: 1.0.0
