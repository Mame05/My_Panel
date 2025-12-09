// projects/panel-app/src/app/core/components/bottom-navigation/bottom-navigation.component.ts
import { Component, Input, HostListener, signal, inject, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatBadgeModule } from '@angular/material/badge';
import { MatRippleModule } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';

import { TenantService } from '@services/tenant/tenant.service';
import { TenantMenuItem } from '@services/tenant/tenant.models';

@Component({
  selector: 'panel-bottom-navigation',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    MatIconModule,
    MatBadgeModule,
    MatRippleModule,
    MatButtonModule
  ],
  template: `
    <nav class="bottom-nav" [class.hidden]="shouldHide() || hideNav">
      <!-- Menu dynamique depuis le tenant -->
      @for (item of visibleItems(); track item.key) {
        <a
          [routerLink]="item.route"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: item.route === '/dashboard' || item.route === '/home' }"
          class="nav-item"
          matRipple>

          <mat-icon
            [matBadge]="getBadgeCount(item)"
            [matBadgeHidden]="!getBadgeCount(item)"
            matBadgeColor="warn"
            matBadgeSize="small">
            {{ item.icon.name }}
          </mat-icon>

          <span class="nav-label">{{ item.label }}</span>
        </a>
      }

      <!-- FAB Central pour Badges (SEULEMENT si module activé) -->
      @if (showBadgesFab()) {
        <button
          mat-fab
          class="fab-button"
          [routerLink]="['/rewards/badges']"
          aria-label="Mes Badges">
          <mat-icon>military_tech</mat-icon>
        </button>
      }
    </nav>

    <div class="safe-area-bottom"></div>
  `,
  styleUrls: ['./bottom-navigation.component.scss']
})
export class BottomNavigationComponent {
  @Input() hideNav = false;

  private tenantService = inject(TenantService);

  private lastScrollY = 0;
  shouldHide = signal(false);

  // Badges dynamiques - À connecter aux vrais services
  private badgeCounts = signal<Record<string, number>>({
    pending_surveys: 0, // Sera mis à jour dynamiquement
    notifications: 0,
  });

  constructor() {
    // Debug effect pour diagnostiquer le FAB
    effect(() => {
      const modules = this.tenantService.modules();
      const hasBadges = this.showBadgesFab();
      const menuItems = this.menuItems();

      console.log('📱 BottomNav Debug:', {
        tenantCode: this.tenantService.tenantCode(),
        modules: modules.map(m => ({ type: m.type, enabled: m.enabled })),
        hasBadgesModule: hasBadges,
        menuItemsCount: menuItems.length,
        visibleItemsCount: this.visibleItems().length
      });
    });
  }

  // ================================================================
  // COMPUTED - Items du menu depuis le tenant
  // ================================================================

  /** Tous les items du menu filtrés par modules actifs */
  menuItems = computed(() => {
    const items = this.tenantService.mainMenuItems();

    // Si pas encore chargé, utiliser un menu minimal
    if (items.length === 0 && !this.tenantService.loaded()) {
      return this.getDefaultMenuItems();
    }

    return items;
  });

  /** Items visibles dans la bottom nav */
  visibleItems = computed(() => {
    const items = this.menuItems();
    const hasFab = this.showBadgesFab();

    // Exclure 'badges' car affiché en FAB central (si activé)
    let filtered = items.filter(item => item.key !== 'badges');

    // Exclure aussi 'dashboard' sur mobile (on garde juste 'home')
    filtered = filtered.filter(item => item.key !== 'dashboard');

    // Limiter à 4 items si FAB présent, sinon 5
    const maxItems = hasFab ? 4 : 5;
    return filtered.slice(0, maxItems);
  });

  /** Afficher le FAB Badges uniquement si le module est activé */
  showBadgesFab = computed(() => {
    const isEnabled = this.tenantService.isModuleEnabled('badges');
    return isEnabled;
  });

  // ================================================================
  // LISTENERS
  // ================================================================

  @HostListener('window:scroll')
  onScroll(): void {
    const currentY = window.scrollY;
    this.shouldHide.set(currentY > this.lastScrollY && currentY > 100);
    this.lastScrollY = currentY;
  }

  // ================================================================
  // MÉTHODES
  // ================================================================

  getBadgeCount(item: TenantMenuItem): number {
    if (!item.badge?.show || !item.badge?.source) return 0;
    return this.badgeCounts()[item.badge.source] ?? 0;
  }

  /**
   * Mettre à jour le compteur de badges (appelé depuis l'extérieur)
   */
  updateBadgeCount(source: string, count: number): void {
    this.badgeCounts.update(current => ({
      ...current,
      [source]: count
    }));
  }

  /**
   * Menu par défaut minimal (en attendant le chargement)
   */
  private getDefaultMenuItems(): TenantMenuItem[] {
    return [
      {
        key: 'home',
        label: 'Accueil',
        icon: { name: 'home', active: 'home', library: 'material', custom: null },
        route: '/home',
        position: 'main',
        sortOrder: 1,
        requireAuth: true,
        dependsOnModule: null,
        minLevel: 0,
        badge: { show: false, source: null },
        style: { color: null, highlight: false }
      },
      {
        key: 'surveys',
        label: 'Sondages',
        icon: { name: 'assignment', active: 'assignment', library: 'material', custom: null },
        route: '/surveys',
        position: 'main',
        sortOrder: 2,
        requireAuth: true,
        dependsOnModule: 'survey',
        minLevel: 0,
        badge: { show: true, source: 'pending_surveys' },
        style: { color: null, highlight: false }
      },
      {
        key: 'payments',
        label: 'Paiements',
        icon: { name: 'account_balance_wallet', active: 'account_balance_wallet', library: 'material', custom: null },
        route: '/payments',
        position: 'main',
        sortOrder: 3,
        requireAuth: true,
        dependsOnModule: 'payments',
        minLevel: 0,
        badge: { show: false, source: null },
        style: { color: null, highlight: false }
      },
      {
        key: 'profile',
        label: 'Profil',
        icon: { name: 'person', active: 'person', library: 'material', custom: null },
        route: '/profile',
        position: 'main',
        sortOrder: 4,
        requireAuth: true,
        dependsOnModule: null,
        minLevel: 0,
        badge: { show: false, source: null },
        style: { color: null, highlight: false }
      }
    ];
  }
}
