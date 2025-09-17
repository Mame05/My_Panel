// ================================================================
// projects/shared-services/src/lib/directives/has-permission.directive.ts
// ================================================================
import { Directive, Input, TemplateRef, ViewContainerRef, inject, OnInit, OnDestroy } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { AuthService } from '../auth/auth.service';

@Directive({
  selector: '[hasPermission]',
  standalone: true
})
export class HasPermissionDirective implements OnInit, OnDestroy {
  private templateRef = inject(TemplateRef);
  private viewContainer = inject(ViewContainerRef);
  private authService = inject(AuthService);
  private destroy$ = new Subject<void>();

  @Input() hasPermission!: string; // Format: "resource:action" ou "resource:action1,action2"
  @Input() hasPermissionOperator: 'AND' | 'OR' = 'OR';

  ngOnInit() {
    this.authService.currentUser$.pipe(
      takeUntil(this.destroy$)
    ).subscribe(() => {
      this.updateView();
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private updateView() {
    if (this.checkPermission()) {
      this.viewContainer.createEmbeddedView(this.templateRef);
    } else {
      this.viewContainer.clear();
    }
  }

  private checkPermission(): boolean {
    if (!this.hasPermission) return true;

    // Super admin passe toujours
    if (this.authService.isSuperAdmin()) return true;

    const [resource, actionsStr] = this.hasPermission.split(':');
    if (!resource || !actionsStr) return false;

    const actions = actionsStr.split(',').map(a => a.trim());

    if (this.hasPermissionOperator === 'AND') {
      return actions.every(action =>
        this.authService.hasPermission(resource, action as any)
      );
    } else {
      return actions.some(action =>
        this.authService.hasPermission(resource, action as any)
      );
    }
  }
}
