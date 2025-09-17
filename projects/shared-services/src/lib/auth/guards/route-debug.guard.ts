// ================================================================
// ROUTE GUARD UTILITY - POUR DEBUG DES ROUTES
// ================================================================
// Fichier: projects/shared-services/src/lib/auth/guards/route-debug.guard.ts

import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class RouteDebugGuard implements CanActivate {
  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    console.log('🧭 ROUTE DEBUG GUARD:', {
      url: state.url,
      routeData: route.data,
      params: route.params,
      queryParams: route.queryParams,
      fragment: route.fragment
    });

    return true;
  }
}
