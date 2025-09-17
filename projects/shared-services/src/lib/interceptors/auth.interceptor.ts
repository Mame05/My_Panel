// ================================================================
// AUTH INTERCEPTOR OPTIMISÉ - VERSION AMÉLIORÉE DE VOTRE CODE
// ================================================================
// Fichier: projects/shared-services/src/lib/interceptors/auth.interceptor.ts

import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.token;

  // URLs qui n'ont pas besoin d'authentification
  const publicEndpoints = [
    '/auth/login',
    '/auth/register',
    '/auth/refresh-token',
    '/auth/logout',
    '/auth/reset-password',
    '/auth/forgot-password',
    '/auth/validate-phone',
    '/auth/countries',
    '/auth/health',
    '/health'
  ];

  // Vérifier si c'est un endpoint public
  const isPublicEndpoint = publicEndpoints.some(endpoint =>
    req.url.includes(endpoint)
  );

  // Ajouter le token JWT aux requêtes authentifiées
  if (token && !isPublicEndpoint) {
    console.log('🔑 AUTH INTERCEPTOR - Adding token to request:', req.url);

    const authReq = req.clone({
      setHeaders: {
        'Authorization': `Bearer ${token}`
        // ✅ SUPPRIMÉ Content-Type car pas toujours nécessaire
        // Certaines requêtes (FormData, files) ne veulent pas ce header
      }
    });

    return next(authReq);
  }

  console.log('🔓 AUTH INTERCEPTOR - Public request (no token):', req.url);
  return next(req);
};
