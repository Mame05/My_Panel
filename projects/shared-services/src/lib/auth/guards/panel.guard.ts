// ================================================================
// projects/shared-services/src/lib/guards/panel.guard.ts

import {inject, Injectable} from "@angular/core";
import {CanActivate, Router} from '@angular/router';
import {AuthService} from '../auth.service';
import {MatSnackBar} from '@angular/material/snack-bar';
import {Observable} from 'rxjs';
import {map, take} from 'rxjs/operators';

// ================================================================
@Injectable({
  providedIn: 'root'
})
export class PanelGuard implements CanActivate {
  private authService = inject(AuthService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  canActivate(): Observable<boolean> | boolean {
    return this.authService.currentUser$.pipe(
      take(1),
      map(user => {
        if (!user) {
          this.router.navigate(['/login']);
          return false;
        }

        // Interdire l'accès aux admins sur le panel
        if (this.authService.isAdmin()) {
          this.snackBar.open(
            '👑 Interface admin détectée. Redirection...',
            'Fermer',
            {
              duration: 3000,
              panelClass: ['warning-snackbar']
            }
          );

          // Rediriger vers l'interface admin
          window.location.href = 'http://localhost:4201/admin/dashboard';
          return false;
        }

        return true;
      })
    );
  }
}
