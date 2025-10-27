import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, of } from 'rxjs';
import { Router } from '@angular/router';
import {
  LoginRequest,
  LoginResponse,
  RefreshTokenRequest,
  Usuario,
  ForgotPasswordRequest,
  ResetPasswordRequest
} from '../models/auth.model';
import { environment } from '../../../environments/environment';

//TODO: Al crear una entidad si el token expiro arroja error y no lo crea porque expiro token y debe autenticarse nuevamente

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private apiUrl = `${environment.apiUrl}/auth`;

  // Signal para el usuario actual
  public currentUser = signal<Usuario | null>(null);

  constructor() {
    // Validar tokens al iniciar la aplicación
    this.initializeAuth();
  }

  /**
   * Inicializa la autenticación verificando tokens existentes
   * IMPORTANTE: Valida tanto access token como refresh token antes de cargar el perfil
   */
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

  /**
   * Login de usuario
   */
  login(email: string, password: string): Observable<LoginResponse> {
    const body: LoginRequest = { email, password };
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, body).pipe(
      tap(response => {
        this.saveTokens(response);
        this.loadUserProfile().subscribe();
      })
    );
  }

  /**
   * Logout y limpieza de sesión
   * IMPORTANTE: Valida tokens antes de redirigir
   */
  logout(): void {
    // Limpiar tokens y estado
    this.clearAuth();
    // Redirigir a login
    this.router.navigate(['/login']);
  }

  /**
   * Renovar access token usando refresh token
   * IMPORTANTE: Valida el refresh token antes de hacer la petición
   */
  refreshToken(): Observable<LoginResponse> {
    const refreshToken = this.getRefreshToken();

    // Validar que el refresh token exista y no haya expirado
    if (!refreshToken || this.isTokenExpired(refreshToken)) {
      this.clearAuth();
      return of({} as LoginResponse);
    }

    const body: RefreshTokenRequest = { refresh_token: refreshToken };
    return this.http.post<LoginResponse>(`${this.apiUrl}/refresh`, body).pipe(
      tap(response => this.saveTokens(response)),
      catchError(error => {
        // Si falla el refresh, limpiar autenticación
        this.clearAuth();
        throw error;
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
   * IMPORTANTE: Valida ambos tokens antes de confirmar autenticación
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

    // Si el access token expiró pero el refresh token es válido, aún está autenticado
    // (el interceptor se encargará de renovar el access token)
    return !this.isTokenExpired(refreshToken);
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
  private clearAuth(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    this.currentUser.set(null);
  }
}
