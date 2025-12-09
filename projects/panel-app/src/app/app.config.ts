// projects/panel-app/src/app/app.config.ts
import { ApplicationConfig, provideZoneChangeDetection, APP_INITIALIZER, inject } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { MAT_SNACK_BAR_DEFAULT_OPTIONS } from '@angular/material/snack-bar';
import { provideMarkdown } from 'ngx-markdown';
import { firstValueFrom } from 'rxjs';

import { routes } from './app.routes';

// Interceptors existants
import { authInterceptor } from '@services/interceptors/auth.interceptor';
import { errorInterceptor } from '@services/interceptors/error.interceptor';
import { loadingInterceptor } from '@services/interceptors/loading.interceptor';

// Nouveau: Tenant
import { TenantService } from '@services/tenant/tenant.service';
import { ThemeService } from '@services/tenant/theme.service';
import { tenantInterceptor } from '@services/tenant/tenant.interceptor';

/**
 * Factory pour initialiser le tenant au démarrage de l'application
 * Le ThemeService s'applique automatiquement via son effect()
 */
function initializeTenant(): () => Promise<void> {
  const tenantService = inject(TenantService);
  const themeService = inject(ThemeService); // Injecté pour déclencher son constructor/effect

  return async () => {
    console.log('🚀 APP_INITIALIZER: Loading tenant config...');

    try {
      await firstValueFrom(tenantService.loadConfig());
      console.log('✅ APP_INITIALIZER: Tenant loaded:', tenantService.tenantCode());
    } catch (error) {
      console.error('❌ APP_INITIALIZER: Failed to load tenant:', error);
      // L'app continue même si le tenant échoue (fallback sur config par défaut)
    }
  };
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),

    // Router avec scroll restoration pour mobile
    provideRouter(
      routes,
      withInMemoryScrolling({
        scrollPositionRestoration: 'top'
      })
    ),

    // HTTP avec interceptors (tenantInterceptor en premier pour ajouter X-Tenant-Code)
    provideHttpClient(
      withInterceptors([
        tenantInterceptor,    // ← Nouveau: ajoute X-Tenant-Code
        authInterceptor,
        errorInterceptor,
        loadingInterceptor
      ])
    ),

    // Animations
    provideAnimationsAsync(),

    // Markdown
    provideMarkdown(),

    // APP_INITIALIZER - Charger le tenant AVANT le démarrage de l'app
    {
      provide: APP_INITIALIZER,
      useFactory: initializeTenant,
      multi: true
    },

    // Snackbar config pour mobile (position bottom)
    {
      provide: MAT_SNACK_BAR_DEFAULT_OPTIONS,
      useValue: {
        duration: 3000,
        horizontalPosition: 'center',
        verticalPosition: 'bottom'
      }
    }
  ]
};
