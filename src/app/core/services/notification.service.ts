import { Injectable, signal } from '@angular/core';
import { Notification, NotificationType, NotificationAction } from '../models/notification.model';

export interface NotificationOptions {
  duration?: number;
  actions?: NotificationAction[];
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private notifications = signal<Notification[]>([]);
  private idCounter = 0;

  // Exponemos las notificaciones como readonly
  readonly notifications$ = this.notifications.asReadonly();

  private addNotification(
    type: NotificationType,
    title: string,
    message?: string,
    options?: NotificationOptions
  ): void {
    const id = `notification-${++this.idCounter}`;
    const duration = options?.duration !== undefined ? options.duration : 5000;
    const notification: Notification = {
      id,
      type,
      title,
      message,
      duration,
      actions: options?.actions
    };

    // Agregar notificación
    this.notifications.update(notifs => [...notifs, notification]);

    // Auto-remover después del duration (solo si duration > 0)
    if (duration > 0) {
      setTimeout(() => {
        this.remove(id);
      }, duration);
    }
  }

  success(title: string, message?: string, options?: NotificationOptions): void {
    this.addNotification('success', title, message, options);
  }

  error(title: string, message?: string, options?: NotificationOptions): void {
    this.addNotification('error', title, message, options);
  }

  warning(title: string, message?: string, options?: NotificationOptions): void {
    this.addNotification('warning', title, message, options);
  }

  info(title: string, message?: string, options?: NotificationOptions): void {
    this.addNotification('info', title, message, options);
  }

  remove(id: string): void {
    this.notifications.update(notifs => notifs.filter(n => n.id !== id));
  }

  clear(): void {
    this.notifications.set([]);
  }
}
