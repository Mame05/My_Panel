// ================================================================
// AUTH GUARD SIMPLIFIÉ - SANS APPELS API DANS LES GUARDS
// ================================================================
// Fichier: projects/admin-app/src/app/guards/auth.guard.ts

import { Injectable, inject } from '@angular/core';
import {
  CanActivate,
  CanActivateChild,
  Router,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  UrlTree
} from '@angular/router';
import { Observable, of } from 'rxjs';
import { AuthService } from '../../../../shared-services/src/lib/auth/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate, CanActivateChild {
  private authService = inject(AuthService);
  private router = inject(Router);

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> {
    return this.checkAuthentication(state.url);
  }

  canActivateChild(
    childRoute: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> {
    return this.checkAuthentication(state.url);
  }

  private checkAuthentication(url: string): Observable<boolean | UrlTree> {
    console.log('🛡️ AUTH GUARD - Checking access to:', url);

    // 1. Vérifier si on a un token
    const token = this.authService.token;
    if (!token) {
      console.log('❌ AUTH GUARD - No token, redirecting to login');
      return of(this.router.createUrlTree(['/login'], {
        queryParams: { returnUrl: url }
      }));
    }

    // 2. Token présent = accès autorisé
    // ✅ Ne plus faire d'appel API ici pour éviter la boucle !
    console.log('✅ AUTH GUARD - Token present, access granted');
    console.log('📝 AUTH GUARD - Components will handle profile validation');

    return of(true);
  }
}
