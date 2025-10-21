import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import {PreloadAllModules, provideRouter, withInMemoryScrolling, withPreloading} from '@angular/router';

import { routes } from './app.routes';
import {MAT_DATE_LOCALE} from '@angular/material/core';
import {MAT_SNACK_BAR_DEFAULT_OPTIONS} from '@angular/material/snack-bar';
import {provideAnimations} from '@angular/platform-browser/animations';
import {loadingInterceptor} from '@services/interceptors/loading.interceptor';
import {errorInterceptor} from '@services/interceptors/error.interceptor';
import {authInterceptor} from '@services/interceptors/auth.interceptor';
import {provideHttpClient, withInterceptors} from '@angular/common/http';
import {provideMarkdown} from 'ngx-markdown';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),

    // Router
    provideRouter(
      routes,
      withPreloading(PreloadAllModules),
      withInMemoryScrolling({
        scrollPositionRestoration: 'top'
      })
    ),

    // HTTP Client avec intercepteurs CORRIGÉS
    provideHttpClient(
      withInterceptors([
        authInterceptor,    // ✅ Ajoute le token
        errorInterceptor,   // ✅ Gère les erreurs SANS boucle
        loadingInterceptor  // ✅ Gère le loading
      ])
    ),

    // Animations
    provideAnimations(),

    provideMarkdown(),

    // Configuration Material
    {
      provide: MAT_SNACK_BAR_DEFAULT_OPTIONS,
      useValue: {
        duration: 4000,
        horizontalPosition: 'end',
        verticalPosition: 'top'
      }
    },
    {
      provide: MAT_DATE_LOCALE,
      useValue: 'fr-FR'
    }
  ]
};
