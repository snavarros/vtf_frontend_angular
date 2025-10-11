import { Directive, Input, TemplateRef, ViewContainerRef, OnInit, inject, effect } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';

/**
 * Directiva para mostrar/ocultar elementos basándose en cualquiera de varios permisos
 * Uso: <button *hasAnyPermission="['usuarios:crear', 'usuarios:gestionar']">Acción</button>
 */
@Directive({
  selector: '[hasAnyPermission]',
  standalone: true
})
export class HasAnyPermissionDirective implements OnInit {
  private authService = inject(AuthService);
  private templateRef = inject(TemplateRef<any>);
  private viewContainer = inject(ViewContainerRef);

  @Input() hasAnyPermission!: string[];

  constructor() {
    // Usar effect para reaccionar a cambios en el usuario actual
    effect(() => {
      // Acceder al signal para que Angular detecte cambios
      const user = this.authService.currentUser();
      this.updateView();
    });
  }

  ngOnInit(): void {
    this.updateView();
  }

  private updateView(): void {
    if (this.authService.hasAnyPermission(this.hasAnyPermission)) {
      // Mostrar el elemento
      this.viewContainer.createEmbeddedView(this.templateRef);
    } else {
      // Ocultar el elemento
      this.viewContainer.clear();
    }
  }
}
