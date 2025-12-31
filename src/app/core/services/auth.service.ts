import { Injectable, inject, signal, Injector } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';
import {
  LoginRequest,
  LoginResponse,
  RefreshTokenRequest,
  Usuario,
  ForgotPasswordRequest,
  ResetPasswordRequest
} from '../models/auth.model';
import { NotificationService } from './notification.service';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private injector = inject(Injector);
  private notificationService = inject(NotificationService);
  private apiUrl = `${environment.apiUrl}/auth`;

  // Signal para el usuario actual
  public currentUser = signal<Usuario | null>(null);

  // Referencia al SessionMonitorService (lazy loaded para evitar circular dependency)
  private sessionMonitor?: any;
  private shouldStartMonitoring = false;

  constructor() {
    // Cargar SessionMonitorService de forma lazy (para evitar circular dependency)
    import('./session-monitor.service').then(m => {
      console.log('📦 [AuthService] SessionMonitorService cargado exitosamente');
      this.sessionMonitor = this.injector.get(m.SessionMonitorService);

      // Si hubo intento de iniciar monitoreo antes de que el servicio estuviera listo
      if (this.shouldStartMonitoring) {
        console.log('🔄 [AuthService] Iniciando monitoreo pendiente...');
        this.sessionMonitor.startMonitoring();
        this.shouldStartMonitoring = false;
      }
    });

    // Validar tokens al iniciar la aplicación
    this.initializeAuth();
  }

  /**
   * Inicializa la autenticación verificando tokens existentes
   * IMPORTANTE: Solo valida access token (JWT). El refresh token NO es JWT y no se puede validar en frontend
   */
  private initializeAuth(): void {
    const accessToken = this.getAccessToken();
    const refreshToken = this.getRefreshToken();

    // Si no hay tokens, no hay nada que hacer
    if (!accessToken || !refreshToken) {
      return;
    }

    // Validar access token (es un JWT)
    if (!this.isTokenExpired(accessToken)) {
      // Access token válido, cargar perfil e iniciar monitoreo
      this.loadUserProfile().subscribe({
        next: () => this.startSessionMonitoring()
      });
    } else {
      // Access token expirado, intentar renovar con refresh token
      // (el backend validará si el refresh token es válido)
      this.refreshToken().subscribe({
        next: () => {
          this.loadUserProfile().subscribe({
            next: () => this.startSessionMonitoring()
          });
        },
        error: () => this.clearAuth()
      });
    }
  }

  /**
   * Login de usuario
   */
  login(email: string, password: string): Observable<LoginResponse> {
    const body: LoginRequest = { email, password };
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, body).pipe(
      tap(response => {
        this.saveTokens(response);
        this.loadUserProfile().subscribe({
          next: () => this.startSessionMonitoring()
        });
      })
    );
  }

  /**
   * Logout y limpieza de sesión
   * IMPORTANTE: Valida tokens antes de redirigir
   */
  logout(): void {
    // Detener monitoreo de sesión
    this.stopSessionMonitoring();
    // Limpiar tokens y estado
    this.clearAuth();
    // Cerrar todas las notificaciones y redirigir a login
    this.notificationService.clear();
    this.router.navigate(['/login']);
  }

  /**
   * Renovar access token usando refresh token
   * IMPORTANTE: NO validamos expiración del refresh token en frontend porque NO es un JWT
   * Solo el backend puede validar si el refresh token está expirado
   */
  refreshToken(): Observable<LoginResponse> {
    const refreshToken = this.getRefreshToken();

    console.log('🔄 [AuthService] Intentando renovar token...');

    // Validar que el refresh token exista
    if (!refreshToken) {
      console.error('❌ [AuthService] No hay refresh token disponible');
      this.clearAuth();
      return throwError(() => new Error('No hay refresh token disponible'));
    }

    // NO validamos expiración aquí porque el refresh token NO es un JWT
    // Es un hash aleatorio que solo el backend puede validar contra la BD

    const body: RefreshTokenRequest = { refresh_token: refreshToken };
    return this.http.post<LoginResponse>(`${this.apiUrl}/refresh`, body).pipe(
      tap(response => {
        console.log('✅ [AuthService] Token renovado exitosamente');
        this.saveTokens(response);
      }),
      catchError(error => {
        console.error('❌ [AuthService] Error al renovar token:', error);
        // Si falla el refresh, limpiar autenticación
        this.clearAuth();
        return throwError(() => error);
      })
    );
  }

  /**
   * Cargar perfil del usuario autenticado
   */
  loadUserProfile(): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.apiUrl}/me`).pipe(
      tap(user => this.currentUser.set(user)),
      catchError(error => {
        this.clearAuth();
        throw error;
      })
    );
  }

  /**
   * Solicitar recuperación de contraseña
   */
  forgotPassword(email: string): Observable<{ message: string }> {
    const body: ForgotPasswordRequest = { email };
    return this.http.post<{ message: string }>(`${this.apiUrl}/forgot-password`, body);
  }

  /**
   * Restablecer contraseña con token
   */
  resetPassword(token: string, nueva_password: string): Observable<{ message: string }> {
    const body: ResetPasswordRequest = { token, nueva_password };
    return this.http.post<{ message: string }>(`${this.apiUrl}/reset-password`, body);
  }

  /**
   * Obtener access token del localStorage
   */
  getAccessToken(): string | null {
    return localStorage.getItem('access_token');
  }

  /**
   * Obtener refresh token del localStorage
   */
  getRefreshToken(): string | null {
    return localStorage.getItem('refresh_token');
  }

  /**
   * Verificar si el usuario está autenticado
   * IMPORTANTE: Si hay refresh token, asumimos autenticado (el backend validará al hacer peticiones)
   */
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

    // Si el access token expiró pero hay refresh token, aún consideramos autenticado
    // El interceptor se encargará de renovar el access token con el refresh token
    // Si el refresh token también expiró, el backend lo rechazará y se limpiará la sesión
    return true;
  }

  /**
   * Verificar si el usuario tiene un permiso específico
   */
  hasPermission(permission: string): boolean {
    const user = this.currentUser();
    return user ? user.rol_info.permisos.includes(permission) : false;
  }

  /**
   * Verificar si el usuario tiene cualquiera de los permisos dados
   */
  hasAnyPermission(permissions: string[]): boolean {
    const user = this.currentUser();
    return user ? permissions.some(p => user.rol_info.permisos.includes(p)) : false;
  }

  /**
   * Verificar si el usuario tiene todos los permisos dados
   */
  hasAllPermissions(permissions: string[]): boolean {
    const user = this.currentUser();
    return user ? permissions.every(p => user.rol_info.permisos.includes(p)) : false;
  }

  /**
   * Guardar tokens en localStorage
   */
  private saveTokens(response: LoginResponse): void {
    localStorage.setItem('access_token', response.access_token);
    localStorage.setItem('refresh_token', response.refresh_token);
  }

  /**
   * Verificar si un token JWT ha expirado
   * IMPORTANTE: Esta función es crítica para la validación de tokens
   */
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

  /**
   * Limpiar autenticación (tokens y estado)
   */
  private clearAuth(redirectToLogin = false): void {
    console.log('🗑️ [AuthService] Limpiando autenticación', redirectToLogin ? '(redirigiendo al login)' : '');
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    this.currentUser.set(null);

    if (redirectToLogin) {
      console.log('↪️ [AuthService] Redirigiendo a /login');
      this.notificationService.clear(); // Cerrar todas las notificaciones antes de redirigir
      this.router.navigate(['/login']);
    }
  }

  /**
   * Iniciar monitoreo de sesión
   */
  private startSessionMonitoring(): void {
    if (this.sessionMonitor) {
      console.log('🚀 [AuthService] Solicitando inicio de monitoreo de sesión');
      this.sessionMonitor.startMonitoring();
    } else {
      console.warn('⚠️ [AuthService] SessionMonitor aún no está disponible, marcando para iniciar después...');
      this.shouldStartMonitoring = true;
    }
  }

  /**
   * Detener monitoreo de sesión
   */
  private stopSessionMonitoring(): void {
    this.shouldStartMonitoring = false;
    if (this.sessionMonitor) {
      console.log('🛑 [AuthService] Solicitando detención de monitoreo de sesión');
      this.sessionMonitor.stopMonitoring();
    }
  }
}
