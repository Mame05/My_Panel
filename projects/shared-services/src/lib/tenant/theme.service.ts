// projects/shared-services/src/lib/tenant/theme.service.ts
// ================================================================
// THEME SERVICE - Application dynamique du thème tenant
// ✅ CORRIGÉ: Variables CSS harmonisées pour tous les composants
// ================================================================

import { Injectable, inject, effect } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TenantService } from './tenant.service';
import { TenantTheme } from './tenant.models';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private document = inject(DOCUMENT);
  private tenantService = inject(TenantService);

  constructor() {
    // Appliquer le thème automatiquement quand la config change
    effect(() => {
      const theme = this.tenantService.theme();
      if (theme) {
        this.applyTheme(theme);
      }
    });
  }

  /**
   * Appliquer le thème complet au document
   */
  applyTheme(theme: TenantTheme): void {
    const root = this.document.documentElement;

    console.log('🎨 Applying theme:', theme.colors?.primary);

    // ================================================================
    // COULEURS PRINCIPALES
    // ================================================================
    if (theme.colors) {
      // Générer la palette primaire complète
      this.setPrimaryPalette(root, theme.colors.primary);

      // Couleurs système
      if (theme.colors.success) {
        root.style.setProperty('--success', theme.colors.success);
        root.style.setProperty('--success-color', theme.colors.success);
      }
      if (theme.colors.warning) {
        root.style.setProperty('--warning', theme.colors.warning);
        root.style.setProperty('--warning-color', theme.colors.warning);
      }
      if (theme.colors.error) {
        root.style.setProperty('--error', theme.colors.error);
        root.style.setProperty('--error-color', theme.colors.error);
      }
      if (theme.colors.accent) {
        root.style.setProperty('--accent', theme.colors.accent);
        root.style.setProperty('--accent-color', theme.colors.accent);
      }

      // Background et texte
      if (theme.colors.background) root.style.setProperty('--bg-gray-50', theme.colors.background);
      if (theme.colors.text) root.style.setProperty('--text-primary', theme.colors.text);
    }

    // ================================================================
    // PALETTES ÉTENDUES (si fournies par le backend)
    // ================================================================
    if (theme.primary) {
      Object.entries(theme.primary).forEach(([key, value]) => {
        root.style.setProperty(`--primary-${key}`, value);
      });
    }

    if (theme.system) {
      Object.entries(theme.system).forEach(([key, value]) => {
        root.style.setProperty(`--${key}`, value);
      });
    }

    if (theme.text) {
      Object.entries(theme.text).forEach(([key, value]) => {
        root.style.setProperty(`--text-${key}`, value);
      });
    }

    if (theme.bg) {
      Object.entries(theme.bg).forEach(([key, value]) => {
        root.style.setProperty(`--bg-${key}`, value);
      });
    }

    if (theme.border) {
      Object.entries(theme.border).forEach(([key, value]) => {
        root.style.setProperty(`--border-${key}`, value);
      });
    }

    if (theme.radius) {
      Object.entries(theme.radius).forEach(([key, value]) => {
        root.style.setProperty(`--radius-${key}`, value);
      });
    }

    if (theme.shadow) {
      Object.entries(theme.shadow).forEach(([key, value]) => {
        root.style.setProperty(`--shadow-${key}`, value);
      });
    }

    // ================================================================
    // TYPOGRAPHIE
    // ================================================================
    if (theme.fontFamily) {
      root.style.setProperty('--font-family', theme.fontFamily);
      root.style.fontFamily = theme.fontFamily;
    }

    // ================================================================
    // BORDER RADIUS
    // ================================================================
    if (theme.borderRadius) {
      const radiusMap: Record<string, string> = {
        'none': '0',
        'sm': '0.25rem',
        'md': '0.375rem',
        'lg': '0.5rem',
        'xl': '0.75rem',
        '2xl': '1rem',
        'full': '9999px'
      };
      const radius = radiusMap[theme.borderRadius] ?? '0.5rem';
      root.style.setProperty('--radius-default', radius);
    }

    // ================================================================
    // FAVICON
    // ================================================================
    if (theme.favicon) {
      this.setFavicon(theme.favicon);
    }

    // ================================================================
    // MATERIAL DESIGN TOKENS
    // ================================================================
    this.updateMaterialTokens(root, theme);

    console.log('✅ Theme applied successfully');
  }

  /**
   * Générer la palette de couleurs primaires à partir d'une couleur de base
   */
  private setPrimaryPalette(root: HTMLElement, primaryColor: string): void {
    if (!primaryColor) return;

    // Convertir hex en HSL pour manipuler
    const hsl = this.hexToHSL(primaryColor);

    // Générer les variantes
    const palette: Record<number, string> = {
      50: this.hslToHex(hsl.h, Math.max(0, hsl.s - 30), Math.min(100, hsl.l + 45)),
      100: this.hslToHex(hsl.h, Math.max(0, hsl.s - 20), Math.min(100, hsl.l + 35)),
      200: this.hslToHex(hsl.h, Math.max(0, hsl.s - 10), Math.min(100, hsl.l + 25)),
      300: this.hslToHex(hsl.h, hsl.s, Math.min(100, hsl.l + 15)),
      400: this.hslToHex(hsl.h, hsl.s, Math.min(100, hsl.l + 5)),
      500: primaryColor, // Couleur de base
      600: this.hslToHex(hsl.h, Math.min(100, hsl.s + 5), Math.max(0, hsl.l - 8)),
      700: this.hslToHex(hsl.h, Math.min(100, hsl.s + 10), Math.max(0, hsl.l - 16)),
      800: this.hslToHex(hsl.h, Math.min(100, hsl.s + 15), Math.max(0, hsl.l - 24)),
      900: this.hslToHex(hsl.h, Math.min(100, hsl.s + 20), Math.max(0, hsl.l - 32)),
    };

    // Appliquer au CSS - Palette numérotée
    Object.entries(palette).forEach(([key, value]) => {
      root.style.setProperty(`--primary-${key}`, value);
    });

    // ✅ CORRIGÉ: Définir TOUTES les variables pour compatibilité
    root.style.setProperty('--primary', primaryColor);
    root.style.setProperty('--primary-500', primaryColor);
    root.style.setProperty('--primary-color', primaryColor);

    // Couleurs dérivées pour les boutons et UI
    root.style.setProperty('--primary-hover', palette[600]);
    root.style.setProperty('--primary-light', palette[100]);
    root.style.setProperty('--primary-lighter', palette[50]);
    root.style.setProperty('--primary-dark', palette[700]);
    root.style.setProperty('--primary-darker', palette[800]);

    // RGB pour opacity (utile pour Tailwind-like)
    const rgb = this.hexToRGB(primaryColor);
    root.style.setProperty('--primary-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
  }

  /**
   * Mettre à jour les tokens Material Design
   */
  private updateMaterialTokens(root: HTMLElement, theme: TenantTheme): void {
    const primary = theme.colors?.primary;
    if (!primary) return;

    const hsl = this.hexToHSL(primary);
    const hoverColor = this.hslToHex(hsl.h, Math.min(100, hsl.s + 5), Math.max(0, hsl.l - 8));

    // Text fields
    root.style.setProperty('--mdc-outlined-text-field-focus-outline-color', primary);
    root.style.setProperty('--mdc-outlined-text-field-focus-label-text-color', primary);
    root.style.setProperty('--mdc-filled-text-field-focus-active-indicator-color', primary);

    // Buttons - ✅ IMPORTANT pour mat-flat-button
    root.style.setProperty('--mdc-filled-button-container-color', primary);
    root.style.setProperty('--mdc-filled-button-label-text-color', '#ffffff');
    root.style.setProperty('--mat-filled-button-state-layer-color', primary);
    root.style.setProperty('--mdc-protected-button-container-color', primary);

    // Button hover
    root.style.setProperty('--mat-filled-button-hover-state-layer-opacity', '0.08');
    root.style.setProperty('--mat-filled-button-pressed-state-layer-opacity', '0.12');

    // Checkboxes & Radio
    root.style.setProperty('--mdc-checkbox-selected-checkmark-color', '#fff');
    root.style.setProperty('--mdc-checkbox-selected-focus-icon-color', primary);
    root.style.setProperty('--mdc-checkbox-selected-hover-icon-color', primary);
    root.style.setProperty('--mdc-checkbox-selected-icon-color', primary);
    root.style.setProperty('--mdc-checkbox-selected-pressed-icon-color', primary);

    // Radio buttons
    root.style.setProperty('--mdc-radio-selected-focus-icon-color', primary);
    root.style.setProperty('--mdc-radio-selected-hover-icon-color', primary);
    root.style.setProperty('--mdc-radio-selected-icon-color', primary);
    root.style.setProperty('--mdc-radio-selected-pressed-icon-color', primary);

    // Sliders
    root.style.setProperty('--mdc-slider-handle-color', primary);
    root.style.setProperty('--mdc-slider-active-track-color', primary);
    root.style.setProperty('--mdc-slider-focus-handle-color', primary);

    // Progress
    root.style.setProperty('--mdc-linear-progress-active-indicator-color', primary);
    root.style.setProperty('--mdc-circular-progress-active-indicator-color', primary);

    // FAB
    root.style.setProperty('--mdc-fab-container-color', primary);

    // Tabs
    root.style.setProperty('--mdc-tab-indicator-active-indicator-color', primary);
    root.style.setProperty('--mat-tab-header-active-label-text-color', primary);
    root.style.setProperty('--mat-tab-header-active-ripple-color', primary);
    root.style.setProperty('--mat-tab-header-active-focus-label-text-color', primary);
    root.style.setProperty('--mat-tab-header-active-hover-label-text-color', primary);

    // Chips
    root.style.setProperty('--mdc-chip-elevated-selected-container-color', primary);

    // Toggle / Slide toggle
    root.style.setProperty('--mdc-switch-selected-handle-color', primary);
    root.style.setProperty('--mdc-switch-selected-track-color', this.hslToHex(hsl.h, hsl.s, Math.min(100, hsl.l + 30)));
    root.style.setProperty('--mdc-switch-selected-focus-handle-color', primary);
    root.style.setProperty('--mdc-switch-selected-hover-handle-color', hoverColor);
    root.style.setProperty('--mdc-switch-selected-pressed-handle-color', hoverColor);
  }

  /**
   * Mettre à jour le favicon
   */
  private setFavicon(faviconUrl: string): void {
    let link: HTMLLinkElement | null = this.document.querySelector("link[rel*='icon']");

    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'icon';
      this.document.head.appendChild(link);
    }

    link.href = faviconUrl;
  }

  /**
   * Mettre à jour le titre de la page
   */
  setTitle(title: string): void {
    this.document.title = title;
  }

  // ================================================================
  // UTILITAIRES DE CONVERSION DE COULEURS
  // ================================================================

  private hexToHSL(hex: string): { h: number; s: number; l: number } {
    // Retirer le #
    hex = hex.replace('#', '');

    // Convertir en RGB
    const r = parseInt(hex.substring(0, 2), 16) / 255;
    const g = parseInt(hex.substring(2, 4), 16) / 255;
    const b = parseInt(hex.substring(4, 6), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

      switch (max) {
        case r:
          h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
          break;
        case g:
          h = ((b - r) / d + 2) / 6;
          break;
        case b:
          h = ((r - g) / d + 4) / 6;
          break;
      }
    }

    return {
      h: Math.round(h * 360),
      s: Math.round(s * 100),
      l: Math.round(l * 100)
    };
  }

  private hslToHex(h: number, s: number, l: number): string {
    s /= 100;
    l /= 100;

    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = l - c / 2;

    let r = 0, g = 0, b = 0;

    if (0 <= h && h < 60) {
      r = c; g = x; b = 0;
    } else if (60 <= h && h < 120) {
      r = x; g = c; b = 0;
    } else if (120 <= h && h < 180) {
      r = 0; g = c; b = x;
    } else if (180 <= h && h < 240) {
      r = 0; g = x; b = c;
    } else if (240 <= h && h < 300) {
      r = x; g = 0; b = c;
    } else if (300 <= h && h < 360) {
      r = c; g = 0; b = x;
    }

    const toHex = (n: number) => {
      const hex = Math.round((n + m) * 255).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    };

    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  /**
   * Convertir hex en RGB
   */
  private hexToRGB(hex: string): { r: number; g: number; b: number } {
    hex = hex.replace('#', '');
    return {
      r: parseInt(hex.substring(0, 2), 16),
      g: parseInt(hex.substring(2, 4), 16),
      b: parseInt(hex.substring(4, 6), 16),
    };
  }

  /**
   * Vérifier si une couleur est claire ou foncée
   */
  isLightColor(hex: string): boolean {
    const hsl = this.hexToHSL(hex);
    return hsl.l > 50;
  }

  /**
   * Obtenir une couleur de contraste (noir ou blanc)
   */
  getContrastColor(hex: string): string {
    return this.isLightColor(hex) ? '#000000' : '#ffffff';
  }
}
