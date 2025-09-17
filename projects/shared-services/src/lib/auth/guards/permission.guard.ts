// ================================================================
// PERMISSION GUARD CORRIGÉ - AVEC DEBUG ET LOGS
// ================================================================
// Fichier: projects/shared-services/src/lib/auth/guards/permission.guard.ts

import { Injectable, inject } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router, UrlTree } from '@angular/router';
import { Observable, of } from 'rxjs';
import { map, take, switchMap, catchError } from 'rxjs/operators';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../auth.service';

export interface PermissionRequirement {
  resource: string;
  actions: string[];
  operator?: 'AND' | 'OR'; // Par défaut OR
}

@Injectable({
  providedIn: 'root'
})
export class PermissionGuard implements CanActivate {
  private authService = inject(AuthService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> {
    console.log('🔑 PERMISSION GUARD - Checking permissions for:', state.url);

    return this.authService.currentUser$.pipe(
      take(1),
      switchMap(user => {
        // Si pas d'utilisateur, essayer de récupérer le profil
        if (!user && this.authService.token) {
          console.log('🔑 PERMISSION GUARD - No user in state, fetching profile...');
          return this.authService.getProfile().pipe(
            map(fetchedUser => fetchedUser),
            catchError(error => {
              console.error('❌ PERMISSION GUARD - Profile fetch failed:', error);
              return of(null);
            })
          );
        }
        return of(user);
      }),
      map(user => {
        if (!user) {
          console.log('❌ PERMISSION GUARD - No user, redirecting to login');
          return this.router.createUrlTree(['/login'], {
            queryParams: { returnUrl: state.url }
          });
        }

        // Récupérer les permissions requises depuis les données de route
        const requiredPermissions = route.data['requiredPermissions'] as PermissionRequirement[];

        console.log('🔑 PERMISSION GUARD - Required permissions:', requiredPermissions);

        // Pas de permissions requises = accès autorisé
        if (!requiredPermissions || requiredPermissions.length === 0) {
          console.log('✅ PERMISSION GUARD - No permissions required, access granted');
          return true;
        }

        // Super admin passe toujours
        if (this.authService.isSuperAdmin()) {
          console.log('✅ PERMISSION GUARD - Super admin, access granted');
          return true;
        }

        // Admin passe aussi (sauf si permissions très spécifiques)
        if (this.authService.isAdmin()) {
          console.log('✅ PERMISSION GUARD - Admin, access granted');
          return true;
        }

        // Vérifier chaque permission requise
        const hasAccess = this.checkPermissions(requiredPermissions, user);

        console.log('🔑 PERMISSION GUARD - Permission check result:', hasAccess);

        if (!hasAccess) {
          console.log('❌ PERMISSION GUARD - Insufficient permissions');

          this.snackBar.open(
            '🚫 Permissions insuffisantes pour accéder à cette page',
            'Fermer',
            {
              duration: 5000,
              panelClass: ['error-snackbar']
            }
          );

          return this.router.createUrlTree(['/unauthorized']);
        }

        console.log('✅ PERMISSION GUARD - Access granted');
        return true;
      })
    );
  }

  /**
   * Vérifier les permissions selon les exigences
   */
  private checkPermissions(requirements: PermissionRequirement[], user: any): boolean {
    console.log('🔍 PERMISSION GUARD - Checking detailed permissions...');

    return requirements.every(requirement => {
      const { resource, actions, operator = 'OR' } = requirement;

      console.log('🔍 Checking requirement:', { resource, actions, operator });

      if (operator === 'AND') {
        // L'utilisateur doit avoir TOUTES les actions
        const hasAllActions = actions.every(action => {
          const hasPermission = this.authService.hasPermission(resource, action as any);
          console.log(`  ${resource}:${action} = ${hasPermission ? '✅' : '❌'}`);
          return hasPermission;
        });
        console.log(`  AND result: ${hasAllActions ? '✅' : '❌'}`);
        return hasAllActions;
      } else {
        // L'utilisateur doit avoir AU MOINS UNE action (OR)
        const hasAnyAction = actions.some(action => {
          const hasPermission = this.authService.hasPermission(resource, action as any);
          console.log(`  ${resource}:${action} = ${hasPermission ? '✅' : '❌'}`);
          return hasPermission;
        });
        console.log(`  OR result: ${hasAnyAction ? '✅' : '❌'}`);
        return hasAnyAction;
      }
    });
  }
}
