// ===== projects/shared-services/src/lib/toast/toast.service.ts =====

import { Injectable, inject } from '@angular/core';
import { MatSnackBar, MatSnackBarConfig, MatSnackBarRef } from '@angular/material/snack-bar';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastOptions {
  duration?: number;
  action?: string;
  horizontalPosition?: 'start' | 'center' | 'end' | 'left' | 'right';
  verticalPosition?: 'top' | 'bottom';
  panelClass?: string | string[];
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private snackBar = inject(MatSnackBar);

  private readonly defaultConfig: MatSnackBarConfig = {
    duration: 3000,
    horizontalPosition: 'center',
    verticalPosition: 'bottom',
  };

  // ============================================
  // Méthodes principales
  // ============================================

  /**
   * Afficher un toast de succès ✓
   */
  success(message: string, duration?: number): MatSnackBarRef<any> {
    return this.show(message, 'success', { duration });
  }

  /**
   * Afficher un toast d'erreur ✕
   */
  error(message: string, duration?: number): MatSnackBarRef<any> {
    return this.show(message, 'error', { duration: duration || 5000 });
  }

  /**
   * Afficher un toast d'information ℹ
   */
  info(message: string, duration?: number): MatSnackBarRef<any> {
    return this.show(message, 'info', { duration });
  }

  /**
   * Afficher un toast d'avertissement ⚠
   */
  warning(message: string, duration?: number): MatSnackBarRef<any> {
    return this.show(message, 'warning', { duration: duration || 4000 });
  }

  /**
   * Afficher un toast personnalisé
   */
  show(
    message: string,
    type: ToastType = 'info',
    options: ToastOptions = {}
  ): MatSnackBarRef<any> {
    const icon = this.getIcon(type);
    const config: MatSnackBarConfig = {
      ...this.defaultConfig,
      duration: options.duration || this.defaultConfig.duration,
      horizontalPosition: options.horizontalPosition || this.defaultConfig.horizontalPosition,
      verticalPosition: options.verticalPosition || this.defaultConfig.verticalPosition,
      panelClass: this.getPanelClasses(type, options.panelClass),
    };

    return this.snackBar.open(
      `${icon} ${message}`,
      options.action || 'OK',
      config
    );
  }

  /**
   * Toast avec action personnalisée qui retourne une Promise
   */
  showWithAction(
    message: string,
    action: string,
    type: ToastType = 'info',
    duration: number = 5000
  ): Promise<boolean> {
    return new Promise((resolve) => {
      const icon = this.getIcon(type);
      const config: MatSnackBarConfig = {
        ...this.defaultConfig,
        duration,
        panelClass: this.getPanelClasses(type),
      };

      const snackBarRef = this.snackBar.open(
        `${icon} ${message}`,
        action,
        config
      );

      snackBarRef.onAction().subscribe(() => resolve(true));
      snackBarRef.afterDismissed().subscribe(() => resolve(false));
    });
  }

  /**
   * Toast persistant (ne se ferme pas automatiquement)
   */
  persistent(message: string, type: ToastType = 'info'): MatSnackBarRef<any> {
    const icon = this.getIcon(type);
    const config: MatSnackBarConfig = {
      ...this.defaultConfig,
      duration: undefined, // Pas de fermeture automatique
      panelClass: this.getPanelClasses(type),
    };

    return this.snackBar.open(
      `${icon} ${message}`,
      'FERMER',
      config
    );
  }

  /**
   * Toast de chargement (avec spinner)
   */
  loading(message: string = 'Chargement...'): MatSnackBarRef<any> {
    const config: MatSnackBarConfig = {
      ...this.defaultConfig,
      duration: undefined,
      panelClass: ['toast-loading', 'toast-info'],
    };

    return this.snackBar.open(
      `⏳ ${message}`,
      '',
      config
    );
  }

  /**
   * Fermer tous les toasts
   */
  dismiss(): void {
    this.snackBar.dismiss();
  }

  // ============================================
  // Méthodes utilitaires
  // ============================================

  private getIcon(type: ToastType): string {
    const icons: Record<ToastType, string> = {
      success: '✓',
      error: '✕',
      info: 'ℹ',
      warning: '⚠'
    };
    return icons[type];
  }

  private getPanelClasses(type: ToastType, additional?: string | string[]): string[] {
    const baseClasses = [`toast-${type}`];

    if (additional) {
      if (Array.isArray(additional)) {
        baseClasses.push(...additional);
      } else {
        baseClasses.push(additional);
      }
    }

    return baseClasses;
  }

  // ============================================
  // Méthodes de convenance
  // ============================================

  /**
   * Toast de succès avec XP/Points
   */
  successWithReward(message: string, xp?: number, points?: number): MatSnackBarRef<any> {
    let fullMessage = message;

    if (xp && points) {
      fullMessage += ` (+${xp} XP, +${points} pts)`;
    } else if (xp) {
      fullMessage += ` (+${xp} XP)`;
    } else if (points) {
      fullMessage += ` (+${points} pts)`;
    }

    return this.success(fullMessage);
  }

  /**
   * Toast d'erreur réseau
   */
  networkError(customMessage?: string): MatSnackBarRef<any> {
    return this.error(
      customMessage || 'Erreur de connexion. Vérifiez votre connexion Internet.',
      5000
    );
  }

  /**
   * Toast de sauvegarde réussie
   */
  saved(itemName?: string): MatSnackBarRef<any> {
    return this.success(
      itemName ? `${itemName} enregistré avec succès` : 'Enregistré avec succès'
    );
  }

  /**
   * Toast de suppression réussie
   */
  deleted(itemName?: string): MatSnackBarRef<any> {
    return this.success(
      itemName ? `${itemName} supprimé avec succès` : 'Supprimé avec succès'
    );
  }

  /**
   * Toast de confirmation avec undo
   */
  async confirmWithUndo(
    message: string,
    duration: number = 5000
  ): Promise<boolean> {
    return this.showWithAction(message, 'ANNULER', 'info', duration);
  }
}
