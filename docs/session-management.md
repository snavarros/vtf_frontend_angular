# Gestión de Sesión y Expiración de Tokens

## Problema Identificado

Cuando un usuario está creando o editando información en un formulario y el token de acceso expira, la aplicación rechaza la petición sin advertir previamente al usuario. Esto resulta en:

- **Pérdida de datos**: El formulario no se envía y el usuario pierde todo su progreso
- **Experiencia frustrante**: El usuario no entiende por qué no puede guardar
- **Falta de transparencia**: No hay indicación de que la sesión está por expirar

## Solución Implementada

Se ha implementado un sistema completo de monitoreo y gestión de sesión que incluye:

### 1. SessionMonitorService

**Ubicación**: `src/app/core/services/session-monitor.service.ts`

Un servicio que monitorea activamente el estado de la sesión del usuario y realiza las siguientes funciones:

#### Características principales:

- **Monitoreo continuo**: Verifica cada 60 segundos el tiempo restante del token
- **Advertencia proactiva**: Muestra notificación 5 minutos antes de que expire el token
- **Renovación automática**: Si el usuario está activo, renueva el token automáticamente cuando faltan 10 minutos
- **Detección de actividad**: Registra interacciones del usuario (clicks, scroll, tecleo) para determinar si está trabajando
- **Extensión manual**: Permite al usuario extender su sesión mediante un botón en la notificación

#### Configuración:

```typescript
private readonly CHECK_INTERVAL = 60000; // Verificar cada 60 segundos
private readonly WARNING_TIME = 5 * 60 * 1000; // Advertir 5 minutos antes
private readonly AUTO_REFRESH_TIME = 10 * 60 * 1000; // Renovar automáticamente si faltan 10 minutos
```

### 2. Sistema de Notificaciones Mejorado

#### NotificationAction (nuevo)

**Ubicación**: `src/app/core/models/notification.model.ts`

Se agregó soporte para acciones (botones) en las notificaciones:

```typescript
export interface NotificationAction {
  label: string;
  action: () => void;
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message?: string;
  duration?: number;
  actions?: NotificationAction[]; // ✨ NUEVO
}
```

#### NotificationService actualizado

**Ubicación**: `src/app/core/services/notification.service.ts`

Ahora acepta opciones adicionales incluyendo acciones:

```typescript
export interface NotificationOptions {
  duration?: number; // 0 = no auto-cerrar
  actions?: NotificationAction[];
}

warning(title: string, message?: string, options?: NotificationOptions): void
```

#### ToastComponent mejorado

**Ubicación**: `src/app/core/components/toast/toast.component.html`

El componente toast ahora renderiza botones de acción cuando están presentes:

```html
<!-- Botones de acción -->
@if (notification.actions && notification.actions.length > 0) {
  <div class="mt-3 flex gap-2">
    @for (action of notification.actions; track $index) {
      <button (click)="executeAction(action, notification.id)">
        {{ action.label }}
      </button>
    }
  </div>
}
```

### 3. Integración con AuthService

**Ubicación**: `src/app/core/services/auth.service.ts`

El servicio de autenticación ahora:

1. **Inicia el monitoreo** después de un login exitoso
2. **Inicia el monitoreo** al inicializar la aplicación si hay tokens válidos
3. **Detiene el monitoreo** cuando el usuario hace logout

```typescript
private startSessionMonitoring(): void {
  if (this.sessionMonitor) {
    this.sessionMonitor.startMonitoring();
  }
}

private stopSessionMonitoring(): void {
  if (this.sessionMonitor) {
    this.sessionMonitor.stopMonitoring();
  }
}
```

## Flujo de Operación

### Escenario 1: Usuario Activo

1. Usuario está trabajando en un formulario
2. 10 minutos antes de que expire el token, el sistema detecta actividad reciente
3. **Automáticamente renueva el token** sin interrumpir al usuario
4. El usuario continúa trabajando sin problemas

### Escenario 2: Usuario Inactivo

1. Usuario está inactivo (no hay clicks, scroll, o tecleo en los últimos 2 minutos)
2. 5 minutos antes de que expire el token, el sistema muestra una notificación:
   ```
   ⚠️ Sesión por Expirar
   Tu sesión expirará en 5 minuto(s). Haz clic en "Extender Sesión"
   o continúa trabajando para mantener tu sesión activa.

   [Extender Sesión]
   ```
3. El usuario puede:
   - **Hacer clic en "Extender Sesión"**: Renueva inmediatamente el token
   - **Continuar trabajando**: El siguiente chequeo detectará actividad y renovará automáticamente
   - **Ignorar**: El token expirará y será redirigido a login con mensaje explicativo

### Escenario 3: Token Expirado

1. Si el token expira (refresh token también expirado o inválido)
2. El interceptor muestra notificación:
   ```
   ⚠️ Sesión Expirada
   Tu sesión ha expirado. Por favor, inicia sesión nuevamente.
   ```
3. Redirige automáticamente a `/login`

## Beneficios

### Para el Usuario

- ✅ **Sin pérdida de datos**: La sesión se renueva automáticamente mientras trabaja
- ✅ **Transparencia**: Sabe exactamente cuándo va a expirar su sesión
- ✅ **Control**: Puede extender manualmente su sesión si lo necesita
- ✅ **Experiencia fluida**: No hay interrupciones inesperadas

### Para el Sistema

- ✅ **Seguridad mantenida**: Los tokens siguen expirando normalmente
- ✅ **Mejor UX**: Reduce frustración y tickets de soporte
- ✅ **Inteligente**: Solo renueva cuando hay actividad real del usuario
- ✅ **Escalable**: El monitoreo es eficiente (chequeos cada 60 segundos)

## Configuración y Personalización

### Ajustar tiempos de advertencia

Editar `session-monitor.service.ts`:

```typescript
private readonly CHECK_INTERVAL = 60000; // Frecuencia de chequeo
private readonly WARNING_TIME = 5 * 60 * 1000; // Tiempo de advertencia
private readonly AUTO_REFRESH_TIME = 10 * 60 * 1000; // Tiempo de renovación automática
```

### Modificar ventana de actividad

```typescript
private hasRecentActivity(): boolean {
  const timeSinceLastActivity = Date.now() - this.lastActivity;
  return timeSinceLastActivity < 2 * 60 * 1000; // Cambiar 2 minutos
}
```

### Personalizar eventos de actividad

```typescript
private setupActivityMonitoring(): void {
  const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
  // Agregar o quitar eventos según necesidad
}
```

## Testing

Para probar la funcionalidad:

1. **Simular expiración cercana**: Modificar `WARNING_TIME` a 30 segundos
2. **Verificar renovación automática**: Trabajar en un formulario y verificar que no se interrumpe
3. **Verificar advertencia**: Dejar la aplicación inactiva y esperar la notificación
4. **Verificar botón de extensión**: Hacer clic en "Extender Sesión" y verificar que renueva

## Archivos Modificados

- ✅ `src/app/core/services/session-monitor.service.ts` (NUEVO)
- ✅ `src/app/core/models/notification.model.ts`
- ✅ `src/app/core/services/notification.service.ts`
- ✅ `src/app/core/components/toast/toast.component.ts`
- ✅ `src/app/core/components/toast/toast.component.html`
- ✅ `src/app/core/services/auth.service.ts`

## Consideraciones Técnicas

### Evitar Dependencias Circulares

El `SessionMonitorService` se carga de forma lazy en el `AuthService` para evitar dependencias circulares:

```typescript
import('./session-monitor.service').then(m => {
  this.sessionMonitor = inject(m.SessionMonitorService);
});
```

### Performance

- El monitoreo consume recursos mínimos (chequeo cada 60 segundos)
- Los event listeners usan `{ passive: true }` para mejor rendimiento
- Las notificaciones no bloquean el hilo principal

### Seguridad

- Los tokens siguen expirando según la configuración del backend
- El sistema solo facilita la renovación, no extiende la validez base del token
- La detección de actividad asegura que solo usuarios activos mantengan su sesión
