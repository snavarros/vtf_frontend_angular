import { Injectable, signal } from '@angular/core';
import { Notification, NotificationType } from '../models/notification.model';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private notifications = signal<Notification[]>([]);
  private idCounter = 0;

  // Exponemos las notificaciones como readonly
  readonly notifications$ = this.notifications.asReadonly();

  private addNotification(type: NotificationType, title: string, message?: string, duration: number = 5000): void {
    const id = `notification-${++this.idCounter}`;
    const notification: Notification = {
      id,
      type,
      title,
      message,
      duration
    };

    // Agregar notificación
    this.notifications.update(notifs => [...notifs, notification]);

    // Auto-remover después del duration
    if (duration > 0) {
      setTimeout(() => {
        this.remove(id);
      }, duration);
    }
  }

  success(title: string, message?: string, duration?: number): void {
    this.addNotification('success', title, message, duration);
  }

  error(title: string, message?: string, duration?: number): void {
    this.addNotification('error', title, message, duration);
  }

  warning(title: string, message?: string, duration?: number): void {
    this.addNotification('warning', title, message, duration);
  }

  info(title: string, message?: string, duration?: number): void {
    this.addNotification('info', title, message, duration);
  }

  remove(id: string): void {
    this.notifications.update(notifs => notifs.filter(n => n.id !== id));
  }

  clear(): void {
    this.notifications.set([]);
  }
}
