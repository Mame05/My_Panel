// ================================================================
// TENANT INTERCEPTOR - Ajoute le header X-Tenant-Code aux requêtes
// projects/shared-services/src/lib/tenant/tenant.interceptor.ts
// ================================================================

import { HttpInterceptorFn, HttpRequest, HttpHandlerFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { TenantService } from './tenant.service';

/**
 * Interceptor fonctionnel pour ajouter le code tenant aux requêtes HTTP
 *
 * Utilise getResolvedCode() au lieu de tenantCode() car :
 * - getResolvedCode() retourne le code résolu depuis URL/storage IMMÉDIATEMENT
 * - tenantCode() peut retourner le défaut si la config n'est pas encore chargée
 *
 * Usage dans app.config.ts:
 * ```typescript
 * import { tenantInterceptor } from '@services/tenant';
 *
 * export const appConfig: ApplicationConfig = {
 *   providers: [
 *     provideHttpClient(
 *       withInterceptors([tenantInterceptor])
 *     )
 *   ]
 * };
 * ```
 */
export const tenantInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
) => {
  const tenantService = inject(TenantService);

  // Utiliser getResolvedCode() pour avoir le code résolu depuis URL/storage
  // même avant que la config soit chargée
  const tenantCode = tenantService.getResolvedCode();

  // Si on a un code tenant, l'ajouter au header
  if (tenantCode) {
    const modifiedReq = req.clone({
      setHeaders: {
        'X-Tenant-Code': tenantCode
      }
    });
    return next(modifiedReq);
  }

  return next(req);
};
