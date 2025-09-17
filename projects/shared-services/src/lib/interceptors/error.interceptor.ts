// ================================================================
// projects/shared-services/src/lib/interceptors/error.interceptor.ts
// ================================================================
import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const snackBar = inject(MatSnackBar);
  const authService = inject(AuthService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      let errorMessage = 'Une erreur est survenue';
      let shouldShowSnackbar = true;
      let redirectPath: string | null = null;

      switch (error.status) {
        case 401:
          // Token expiré ou invalide - déconnexion locale immédiate
          errorMessage = 'Session expirée. Reconnexion nécessaire.';
          authService.clearSession(); // Méthode directe sans appel API
          redirectPath = '/login';
          break;

        case 403:
          // Permissions insuffisantes
          errorMessage = 'Permissions insuffisantes pour cette action';
          redirectPath = '/unauthorized';
          break;

        case 404:
          errorMessage = 'Ressource non trouvée';
          break;

        case 429:
          errorMessage = 'Trop de requêtes. Veuillez patienter.';
          break;

        case 500:
          errorMessage = 'Erreur serveur. Veuillez réessayer plus tard.';
          break;

        case 0:
          errorMessage = 'Impossible de contacter le serveur';
          break;

        default:
          if (error.error?.message) {
            errorMessage = error.error.message;
          }
      }

      // Afficher le message d'erreur (sauf pour certaines requêtes)
      if (shouldShowSnackbar && !req.url.includes('/auth/login')) {
        snackBar.open(errorMessage, 'Fermer', {
          duration: 5000,
          panelClass: ['error-snackbar']
        });
      }

      // Redirection si nécessaire
      if (redirectPath) {
        setTimeout(() => {
          router.navigate([redirectPath]);
        }, 100);
      }

      return throwError(() => error);
    })
  );
};
