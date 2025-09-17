// ================================================================
// LOADING INTERCEPTOR OPTIMISÉ
// ================================================================
// Fichier: projects/shared-services/src/lib/interceptors/loading.interceptor.ts

import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { LoadingService } from '../loading/loading.service';

export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loadingService = inject(LoadingService);

  // URLs à ignorer pour le loading (requêtes rapides/fréquentes)
  const skipLoadingEndpoints = [
    '/auth/refresh-token',
    '/auth/logout',
    '/health',
    '/ping'
  ];

  // Vérifier si on doit ignorer le loading
  const skipLoading = req.headers.has('X-Skip-Loading') ||
    skipLoadingEndpoints.some(endpoint => req.url.includes(endpoint));

  if (!skipLoading) {
    console.log('⏳ LOADING INTERCEPTOR - Starting loading for:', req.url);
    loadingService.setLoading(true);
  }

  return next(req).pipe(
    finalize(() => {
      if (!skipLoading) {
        console.log('✅ LOADING INTERCEPTOR - Stopping loading for:', req.url);
        loadingService.setLoading(false);
      }
    })
  );
};
