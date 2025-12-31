import { Injectable, inject, signal, effect } from '@angular/core';
import { Router } from '@angular/router';
import { interval, Subscription } from 'rxjs';
import { NotificationService } from './notification.service';
import { AuthService } from './auth.service';

/**
 * Servicio para monitorear la sesión del usuario y advertir antes de que expire
 *
 * Funcionalidades:
 * 1. Monitorea el tiempo de expiración del access token
 * 2. Muestra advertencia 5 minutos antes de que expire
 * 3. Renueva automáticamente el token si el usuario interactúa con la aplicación
 * 4. Permite extender la sesión manualmente
 */
@Injectable({
  providedIn: 'root'
})
export class SessionMonitorService {
  private authService = inject(AuthService);
  private notificationService = inject(NotificationService);
  private router = inject(Router);

  // Configuración
  private readonly CHECK_INTERVAL = 60000; // Verificar cada 60 segundos
  private readonly WARNING_TIME = 5 * 60 * 1000; // Advertir 5 minutos antes
  private readonly AUTO_REFRESH_TIME = 10 * 60 * 1000; // Renovar automáticamente si faltan 10 minutos

  // Estado
  private monitorSubscription?: Subscription;
  private lastActivity = Date.now();
  private warningShown = signal<boolean>(false);

  constructor() {
    // Monitorear actividad del usuario
    this.setupActivityMonitoring();
  }

  /**
   * Iniciar el monitoreo de sesión
   */
  startMonitoring(): void {
    console.log('🔵 [SessionMonitor] Iniciando monitoreo de sesión');

    // Detener monitoreo anterior si existe
    this.stopMonitoring();

    // Iniciar nuevo monitoreo
    this.monitorSubscription = interval(this.CHECK_INTERVAL).subscribe(() => {
      this.checkSession();
    });

    // Realizar primera verificación inmediatamente
    this.checkSession();
  }

  /**
   * Detener el monitoreo de sesión
   */
  stopMonitoring(): void {
    if (this.monitorSubscription) {
      console.log('🔴 [SessionMonitor] Deteniendo monitoreo de sesión');
      this.monitorSubscription.unsubscribe();
      this.monitorSubscription = undefined;
    }
    this.warningShown.set(false);
  }

  /**
   * Extender la sesión renovando el token
   */
  extendSession(): void {
    console.log('🟢 [SessionMonitor] Usuario solicitó extender sesión manualmente');
    this.authService.refreshToken().subscribe({
      next: () => {
        console.log('✅ [SessionMonitor] Sesión extendida exitosamente');
        this.warningShown.set(false);
        this.notificationService.success(
          'Sesión Extendida',
          'Tu sesión ha sido renovada exitosamente.'
        );
      },
      error: () => {
        console.error('❌ [SessionMonitor] Error al extender sesión manualmente');
        this.stopMonitoring();
        this.notificationService.error(
          'Sesión Expirada',
          'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.'
        );
        // Redirigir al login
        setTimeout(() => {
          this.notificationService.clear(); // Cerrar todas las notificaciones antes de redirigir
          this.router.navigate(['/login']);
        }, 2000);
      }
    });
  }

  /**
   * Verificar el estado de la sesión
   */
  private checkSession(): void {
    const accessToken = this.authService.getAccessToken();

    if (!accessToken) {
      console.log('⚠️ [SessionMonitor] No hay token de acceso, deteniendo monitoreo y redirigiendo');
      this.stopMonitoring();

      // Si no hay token, significa que la sesión se perdió - redirigir al login
      this.notificationService.warning(
        'Sesión Finalizada',
        'Tu sesión ha finalizado. Por favor, inicia sesión nuevamente.'
      );
      setTimeout(() => {
        this.notificationService.clear(); // Cerrar todas las notificaciones antes de redirigir
        this.router.navigate(['/login']);
      }, 1500);
      return;
    }

    const timeUntilExpiry = this.getTimeUntilExpiry(accessToken);
    const minutesLeft = Math.floor(timeUntilExpiry / 60000);
    const secondsLeft = Math.floor((timeUntilExpiry % 60000) / 1000);

    // Si el token ya expiró (tiempo negativo o cero)
    if (timeUntilExpiry <= 0) {
      console.error('❌ [SessionMonitor] Access token expirado. Cerrando sesión...');
      this.stopMonitoring();

      // Eliminar tokens del localStorage
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');

      // Mostrar notificación
      this.notificationService.warning(
        'Sesión Expirada',
        'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.'
      );

      // Redirigir al login
      setTimeout(() => {
        this.notificationService.clear(); // Cerrar todas las notificaciones antes de redirigir
        this.router.navigate(['/login']);
      }, 1500);
      return;
    }

    console.log(`⏱️ [SessionMonitor] Tiempo restante: ${minutesLeft}m ${secondsLeft}s (${timeUntilExpiry}ms)`);

    // Si el token está por expirar y hay actividad reciente, renovarlo automáticamente
    if (timeUntilExpiry <= this.AUTO_REFRESH_TIME && this.hasRecentActivity()) {
      console.log(`🔄 [SessionMonitor] Token por expirar (≤${this.AUTO_REFRESH_TIME/60000}min) con actividad reciente. Renovando automáticamente...`);
      this.autoRenewToken(false); // No forzar, respetar si ya se mostró advertencia
      return;
    }

    // Si el token está por expirar pronto, mostrar advertencia
    if (timeUntilExpiry <= this.WARNING_TIME && !this.warningShown()) {
      console.log(`⚠️ [SessionMonitor] Token por expirar en ${minutesLeft} minutos. Mostrando advertencia...`);
      this.showWarning(minutesLeft);
    }

    // Si ya se mostró advertencia pero el tiempo aumentó (token renovado), resetear
    if (timeUntilExpiry > this.WARNING_TIME && this.warningShown()) {
      console.log('✅ [SessionMonitor] Token renovado, ocultando advertencia');
      this.warningShown.set(false);
    }
  }

  /**
   * Obtener tiempo en milisegundos hasta que expire el token
   */
  private getTimeUntilExpiry(token: string): number {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));

      if (!payload.exp) {
        return 0;
      }

      const expiryTime = payload.exp * 1000; // Convertir a milisegundos
      const currentTime = Date.now();
      return expiryTime - currentTime;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Mostrar advertencia de sesión por expirar
   */
  private showWarning(minutesLeft: number): void {
    console.log(`🔔 [SessionMonitor] Mostrando notificación de advertencia (${minutesLeft} minutos restantes)`);
    this.warningShown.set(true);

    this.notificationService.warning(
      'Sesión por Expirar',
      `Tu sesión expirará en ${minutesLeft} minuto(s). Haz clic en "Extender Sesión" o continúa trabajando para mantener tu sesión activa.`,
      {
        duration: 0, // No auto-cerrar
        actions: [
          {
            label: 'Extender Sesión',
            action: () => this.extendSession()
          }
        ]
      }
    );
  }

  /**
   * Renovar token automáticamente si hay actividad reciente
   * @param force Si es true, fuerza la renovación aunque ya se haya mostrado advertencia
   */
  private autoRenewToken(force: boolean = false): void {
    // Solo renovar si no se ha mostrado advertencia aún, a menos que se fuerce
    if (!force && this.warningShown()) {
      console.log('ℹ️ [SessionMonitor] No se renueva automáticamente porque ya se mostró advertencia');
      return;
    }

    console.log(`🔄 [SessionMonitor] Iniciando renovación ${force ? 'FORZADA' : 'automática'} del token...`);
    this.authService.refreshToken().subscribe({
      next: () => {
        console.log('✅ [SessionMonitor] Token renovado automáticamente exitosamente');
        this.warningShown.set(false); // Resetear advertencia después de renovación exitosa
      },
      error: (error) => {
        console.error('❌ [SessionMonitor] Error al renovar token automáticamente:', error);
        this.stopMonitoring();
        this.notificationService.error(
          'Sesión Expirada',
          'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.'
        );
        // Esperar un momento para que se vea la notificación antes de redirigir
        setTimeout(() => {
          this.notificationService.clear(); // Cerrar todas las notificaciones antes de redirigir
          this.router.navigate(['/login']);
        }, 2000);
      }
    });
  }

  /**
   * Verificar si hay actividad reciente del usuario (últimos 2 minutos)
   */
  private hasRecentActivity(): boolean {
    const timeSinceLastActivity = Date.now() - this.lastActivity;
    const hasActivity = timeSinceLastActivity < 2 * 60 * 1000; // 2 minutos
    const secondsSinceActivity = Math.floor(timeSinceLastActivity / 1000);

    console.log(`👤 [SessionMonitor] Última actividad hace ${secondsSinceActivity}s - Actividad reciente: ${hasActivity ? 'SÍ' : 'NO'}`);

    return hasActivity;
  }

  /**
   * Configurar monitoreo de actividad del usuario
   */
  private setupActivityMonitoring(): void {
    console.log('👁️ [SessionMonitor] Configurando monitoreo de actividad del usuario');

    // Eventos que indican actividad del usuario
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];

    // Variable para controlar logs (solo mostrar cada 30 segundos)
    let lastLogTime = 0;

    events.forEach(event => {
      document.addEventListener(event, () => {
        this.lastActivity = Date.now();

        // Solo loguear actividad cada 30 segundos para no saturar consola
        if (Date.now() - lastLogTime > 30000) {
          console.log(`💫 [SessionMonitor] Actividad detectada (${event})`);
          lastLogTime = Date.now();
        }
      }, { passive: true });
    });
  }
}
