# Manejo Centralizado de Errores

Este documento describe la implementación del sistema centralizado de manejo de errores HTTP siguiendo las especificaciones de `guia-frontend-angular.md`.

## 📋 Implementación

### ErrorHandlerService

**Ubicación**: `src/app/core/services/error-handler.service.ts`

Servicio centralizado que convierte errores HTTP en mensajes amigables para el usuario.

#### Método Principal: `handleError()`

```typescript
handleError(error: HttpErrorResponse): string
```

**Funcionalidad**:
1. ✅ Detecta errores de conexión (status 0)
2. ✅ Extrae mensajes de error del backend si están disponibles (`error.error.error`)
3. ✅ Mapea códigos HTTP a mensajes en español

**Mapeo de Errores**:
- **0**: Error de conexión con el servidor
- **400**: Datos inválidos
- **401**: No autorizado
- **403**: Acceso denegado
- **404**: No encontrado
- **409**: El recurso ya existe
- **410**: Recurso no disponible
- **429**: Demasiadas solicitudes. Intenta más tarde
- **500**: Error interno del servidor
- **502**: Servidor no disponible
- **503**: Servicio temporalmente no disponible
- **Otros**: Error desconocido

#### Métodos Helper

```typescript
isAuthenticationError(error: HttpErrorResponse): boolean  // Error 401
isAuthorizationError(error: HttpErrorResponse): boolean   // Error 403
isRateLimitError(error: HttpErrorResponse): boolean       // Error 429
isValidationError(error: HttpErrorResponse): boolean      // Error 400
isServerError(error: HttpErrorResponse): boolean          // Error 5xx
getFieldErrors(error: HttpErrorResponse): Record<string, string> | null
```

### Integración en Componentes

Todos los componentes de autenticación utilizan el `ErrorHandlerService`:

#### 1. LoginComponent

**Ubicación**: `src/app/features/auth/login/login.component.ts:51-56`

```typescript
this.authService.login(email, password).subscribe({
  next: () => {
    const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/dashboard';
    this.router.navigate([returnUrl]);
  },
  error: (err: HttpErrorResponse) => {
    this.loading.set(false);
    this.error.set(this.errorHandler.handleError(err));
  }
});
```

#### 2. ForgotPasswordComponent

**Ubicación**: `src/app/features/auth/forgot-password/forgot-password.component.ts:50-54`

```typescript
this.authService.forgotPassword(email).subscribe({
  next: (response) => {
    this.loading.set(false);
    this.success.set(true);
  },
  error: (err: HttpErrorResponse) => {
    this.loading.set(false);
    this.error.set(this.errorHandler.handleError(err));
  }
});
```

#### 3. ResetPasswordComponent

**Ubicación**: `src/app/features/auth/reset-password/reset-password.component.ts:77-82`

```typescript
this.authService.resetPassword(this.token(), password).subscribe({
  next: (response) => {
    this.loading.set(false);
    this.success.set(true);
    setTimeout(() => {
      this.router.navigate(['/login']);
    }, 3000);
  },
  error: (err: HttpErrorResponse) => {
    this.loading.set(false);
    this.error.set(this.errorHandler.handleError(err));
  }
});
```

## 🔍 Casos de Uso

### Escenario 1: Error de Validación (400)

**Backend envía**:
```json
{
  "error": "El email ya está registrado"
}
```

**Usuario ve**: "El email ya está registrado"

**Si no hay mensaje específico, usuario ve**: "Datos inválidos"

---

### Escenario 2: Error de Autenticación (401)

**Backend envía**: Status 401

**Usuario ve**: "No autorizado"

**Comportamiento adicional**:
- El `authInterceptor` intenta renovar el token automáticamente
- Si falla la renovación, limpia la sesión y redirige a login

---

### Escenario 3: Error de Permisos (403)

**Backend envía**: Status 403

**Usuario ve**: "Acceso denegado"

**Comportamiento adicional**:
- El usuario es redirigido a `/unauthorized` si intenta acceder a una ruta protegida

---

### Escenario 4: Error de Conexión (0)

**Situación**: Backend no responde / sin conexión a internet

**Usuario ve**: "Error de conexión con el servidor"

---

### Escenario 5: Rate Limiting (429)

**Backend envía**: Status 429

**Usuario ve**: "Demasiadas solicitudes. Intenta más tarde"

---

### Escenario 6: Error del Servidor (500)

**Backend envía**: Status 500

**Usuario ve**: "Error interno del servidor"

---

## 📝 Ejemplos de Uso Avanzado

### Verificar Tipo de Error

```typescript
this.authService.login(email, password).subscribe({
  error: (err: HttpErrorResponse) => {
    if (this.errorHandler.isAuthenticationError(err)) {
      // Manejar error de autenticación específicamente
      this.router.navigate(['/login']);
    } else if (this.errorHandler.isValidationError(err)) {
      // Mostrar errores de validación por campo
      const fieldErrors = this.errorHandler.getFieldErrors(err);
      if (fieldErrors) {
        // Aplicar errores a campos específicos del formulario
        Object.keys(fieldErrors).forEach(field => {
          this.form.get(field)?.setErrors({ backend: fieldErrors[field] });
        });
      }
    } else {
      // Error genérico
      this.error.set(this.errorHandler.handleError(err));
    }
  }
});
```

### Errores por Campo (Formularios)

Si el backend envía errores específicos por campo:

```json
{
  "status": 400,
  "errors": {
    "email": "El formato del email es inválido",
    "password": "La contraseña debe tener al menos 8 caracteres"
  }
}
```

Usar `getFieldErrors()`:

```typescript
error: (err: HttpErrorResponse) => {
  const fieldErrors = this.errorHandler.getFieldErrors(err);
  if (fieldErrors) {
    Object.keys(fieldErrors).forEach(field => {
      const control = this.form.get(field);
      if (control) {
        control.setErrors({ backend: fieldErrors[field] });
      }
    });
  } else {
    this.error.set(this.errorHandler.handleError(err));
  }
}
```

## ✅ Ventajas de la Implementación

1. **Centralización**: Un único lugar para definir mensajes de error
2. **Consistencia**: Todos los componentes muestran mensajes uniformes
3. **Mantenibilidad**: Fácil actualizar mensajes o agregar nuevos códigos
4. **Internacionalización**: Preparado para i18n (cambiar strings a traducciones)
5. **Prioridad al Backend**: Siempre muestra el mensaje del backend si está disponible
6. **Helpers Útiles**: Métodos para identificar tipos de errores rápidamente
7. **Errores por Campo**: Soporte para validaciones específicas de formularios

## 🔄 Flujo Completo de Error

```
Usuario envía formulario
       ↓
Component llama AuthService
       ↓
AuthService hace HTTP request
       ↓
Backend responde con error (ej: 401)
       ↓
AuthInterceptor intenta renovar token (si aplica)
       ↓
Si falla renovación o es otro error
       ↓
Error llega al component
       ↓
Component usa ErrorHandlerService.handleError()
       ↓
Usuario ve mensaje amigable
```

---

**Última actualización**: 2025-10-11
**Versión**: 1.0.0
