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
    // Detener monitoreo anterior si existe
    this.stopMonitoring();

    // Iniciar nuevo monitoreo
    this.monitorSubscription = interval(this.CHECK_INTERVAL).subscribe(() => {
      this.checkSession();
    });
  }

  /**
   * Detener el monitoreo de sesión
   */
  stopMonitoring(): void {
    if (this.monitorSubscription) {
      this.monitorSubscription.unsubscribe();
      this.monitorSubscription = undefined;
    }
    this.warningShown.set(false);
  }

  /**
   * Extender la sesión renovando el token
   */
  extendSession(): void {
    this.authService.refreshToken().subscribe({
      next: () => {
        this.warningShown.set(false);
        this.notificationService.success(
          'Sesión Extendida',
          'Tu sesión ha sido renovada exitosamente.'
        );
      },
      error: () => {
        this.notificationService.error(
          'Error',
          'No se pudo renovar la sesión. Por favor, inicia sesión nuevamente.'
        );
      }
    });
  }

  /**
   * Verificar el estado de la sesión
   */
  private checkSession(): void {
    const accessToken = this.authService.getAccessToken();

    if (!accessToken) {
      this.stopMonitoring();
      return;
    }

    const timeUntilExpiry = this.getTimeUntilExpiry(accessToken);

    // Si el token está por expirar y hay actividad reciente, renovarlo automáticamente
    if (timeUntilExpiry <= this.AUTO_REFRESH_TIME && this.hasRecentActivity()) {
      this.autoRenewToken();
      return;
    }

    // Si el token está por expirar pronto, mostrar advertencia
    if (timeUntilExpiry <= this.WARNING_TIME && !this.warningShown()) {
      this.showWarning(Math.floor(timeUntilExpiry / 60000)); // Convertir a minutos
    }

    // Si ya se mostró advertencia pero el tiempo aumentó (token renovado), resetear
    if (timeUntilExpiry > this.WARNING_TIME && this.warningShown()) {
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
   */
  private autoRenewToken(): void {
    // Solo renovar si no se ha mostrado advertencia aún
    if (this.warningShown()) {
      return;
    }

    this.authService.refreshToken().subscribe({
      next: () => {
        console.log('Token renovado automáticamente');
      },
      error: (error) => {
        console.error('Error al renovar token automáticamente:', error);
      }
    });
  }

  /**
   * Verificar si hay actividad reciente del usuario (últimos 2 minutos)
   */
  private hasRecentActivity(): boolean {
    const timeSinceLastActivity = Date.now() - this.lastActivity;
    return timeSinceLastActivity < 2 * 60 * 1000; // 2 minutos
  }

  /**
   * Configurar monitoreo de actividad del usuario
   */
  private setupActivityMonitoring(): void {
    // Eventos que indican actividad del usuario
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];

    events.forEach(event => {
      document.addEventListener(event, () => {
        this.lastActivity = Date.now();
      }, { passive: true });
    });
  }
}
