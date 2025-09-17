// ================================================================
// ADMIN GUARD CORRIGÉ - AVEC VÉRIFICATION RÔLE ROBUSTE
// ================================================================
// Fichier: projects/shared-services/src/lib/auth/guards/admin.guard.ts

import { Injectable, inject } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { Observable, of } from 'rxjs';
import { map, take, switchMap, catchError } from 'rxjs/operators';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../auth.service';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {
  private authService = inject(AuthService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  canActivate(): Observable<boolean | UrlTree> {
    console.log('👑 ADMIN GUARD - Checking admin access...');

    return this.authService.currentUser$.pipe(
      take(1),
      switchMap(user => {
        // Si pas d'utilisateur, vérifier le profil depuis le backend
        if (!user && this.authService.token) {
          console.log('👑 ADMIN GUARD - No user in state, fetching profile...');
          return this.authService.getProfile().pipe(
            map(fetchedUser => fetchedUser),
            catchError(error => {
              console.error('❌ ADMIN GUARD - Profile fetch failed:', error);
              return of(null);
            })
          );
        }
        return of(user);
      }),
      map(user => {
        if (!user) {
          console.log('❌ ADMIN GUARD - No user, redirecting to login');
          return this.router.createUrlTree(['/login']);
        }

        const isAdmin = this.authService.isAdmin();
        console.log('👑 ADMIN GUARD - Admin check:', {
          userEmail: user.email,
          userRole: user.role?.key,
          isAdmin: isAdmin
        });

        if (!isAdmin) {
          console.log('❌ ADMIN GUARD - Not admin, showing error and redirecting');

          this.snackBar.open(
            '👑 Accès réservé aux administrateurs',
            'Fermer',
            {
              duration: 4000,
              panelClass: ['error-snackbar']
            }
          );

          // Rediriger vers l'interface utilisateur normale
          return this.router.createUrlTree(['/unauthorized']);
        }

        console.log('✅ ADMIN GUARD - Admin access granted');
        return true;
      })
    );
  }
}
