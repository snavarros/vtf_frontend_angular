import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService } from '../../services/notification.service';
import { NotificationType, NotificationAction } from '../../models/notification.model';

interface NotificationConfig {
  icon: string;
  classes: string;
  iconColor: string;
}

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './toast.component.html',
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class ToastComponent {
  private readonly notificationService = inject(NotificationService);

  notifications = this.notificationService.notifications$;

  private readonly configMap: Record<NotificationType, NotificationConfig> = {
    success: {
      icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
      classes: 'flex items-start p-4 mb-3 rounded-lg shadow-lg border transition-all duration-300 ease-in-out bg-green-50 border-green-200 text-green-800',
      iconColor: 'text-green-500'
    },
    error: {
      icon: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z',
      classes: 'flex items-start p-4 mb-3 rounded-lg shadow-lg border transition-all duration-300 ease-in-out bg-red-50 border-red-200 text-red-800',
      iconColor: 'text-red-500'
    },
    warning: {
      icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
      classes: 'flex items-start p-4 mb-3 rounded-lg shadow-lg border transition-all duration-300 ease-in-out bg-yellow-50 border-yellow-200 text-yellow-800',
      iconColor: 'text-yellow-500'
    },
    info: {
      icon: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
      classes: 'flex items-start p-4 mb-3 rounded-lg shadow-lg border transition-all duration-300 ease-in-out bg-blue-50 border-blue-200 text-blue-800',
      iconColor: 'text-blue-500'
    }
  };

  getConfig(type: NotificationType): NotificationConfig {
    return this.configMap[type];
  }

  close(id: string): void {
    this.notificationService.remove(id);
  }

  executeAction(action: NotificationAction, notificationId: string): void {
    // Ejecutar la acción
    action.action();
    // Cerrar la notificación después de ejecutar la acción
    this.close(notificationId);
  }
}
