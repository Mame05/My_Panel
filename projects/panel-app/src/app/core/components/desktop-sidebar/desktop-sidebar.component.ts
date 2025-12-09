// ================================================================
// DESKTOP SIDEBAR - AVEC TENANT SERVICE POUR XP/LEVEL
// projects/panel-app/src/app/core/components/desktop-sidebar/desktop-sidebar.component.ts
// ================================================================
// ✅ MODIF: Utilise TenantService pour level au lieu de currentUser.level
// ================================================================

import { Component, Input, Output, EventEmitter, inject, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatRippleModule } from '@angular/material/core';
import { MatBadgeModule } from '@angular/material/badge';

import { TenantService } from '@services/tenant/tenant.service';
import { TenantMenuItem } from '@services/tenant/tenant.models';

@Component({
  selector: 'panel-desktop-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
    MatRippleModule,
    MatBadgeModule
  ],
  template: `
    <aside class="desktop-sidebar" [class.collapsed]="collapsed">
      <!-- Header -->
      <div class="sidebar-header">
        <div class="logo" routerLink="/home">
          <!-- Logo dynamique depuis le tenant -->
          @if (logoUrl()) {
            <img [src]="logoUrl()" [alt]="tenantName()" class="logo-img" />
          } @else {
            <div class="logo-icon" [style.background]="logoGradient()">
              {{ tenantInitials() }}
            </div>
          }
          <span class="logo-text" *ngIf="!collapsed">{{ tenantName() }}</span>
        </div>
        <button mat-icon-button (click)="onToggle.emit()" class="toggle-btn" aria-label="Basculer la barre latérale">
          <mat-icon>{{ collapsed ? 'menu' : 'menu_open' }}</mat-icon>
        </button>
      </div>

      <!-- User -->
      <div class="user-section">
        <div class="avatar avatar-40" [matTooltip]="collapsed ? getUserName() : ''" matTooltipPosition="right">
          <div class="avatar-inner" [class.has-image]="!!currentUser?.avatar_url">
            <img *ngIf="currentUser?.avatar_url" [src]="currentUser?.avatar_url" [alt]="getUserName()" />
            <span *ngIf="!currentUser?.avatar_url" class="initials">{{ getUserInitials() }}</span>
          </div>
          <!-- ✅ MODIFIÉ: Utilise tenantLevel() au lieu de currentUser.level -->
          <div class="level-badge">Niv. {{ tenantLevel() }}</div>
        </div>

        <div class="user-info" *ngIf="!collapsed">
          <p class="user-name">{{ getUserName() }}</p>
          <!-- ✅ MODIFIÉ: Utilise tenantLevel() -->
          <p class="user-level">Niveau {{ tenantLevel() }}</p>
        </div>
      </div>

      <!-- Nav - Menu dynamique depuis le tenant -->
      <nav class="sidebar-nav">
        @for (item of menuItems(); track item.key) {
          <a
            [routerLink]="item.route"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: item.route === '/home' }"
            class="nav-item"
            matRipple
            [matTooltip]="collapsed ? item.label : ''"
            matTooltipPosition="right">

            <mat-icon
              [matBadge]="getBadgeCount(item)"
              [matBadgeHidden]="!getBadgeCount(item) || !collapsed"
              matBadgeOverlap="false"
              matBadgePosition="above after"
              matBadgeSize="small">
              {{ item.icon.name }}
            </mat-icon>

            <span class="nav-label" *ngIf="!collapsed">{{ item.label }}</span>
            <span class="nav-badge" *ngIf="getBadgeCount(item) && !collapsed">{{ getBadgeCount(item) }}</span>
          </a>
        }
      </nav>

      <!-- Footer -->
      <div class="sidebar-footer">
        <button mat-button class="nav-item" (click)="onLogout.emit()">
          <mat-icon>logout</mat-icon>
          <span *ngIf="!collapsed">Déconnexion</span>
        </button>
      </div>
    </aside>
  `,
  styleUrls: ['./desktop-sidebar.component.scss']
})
export class DesktopSidebarComponent {
  @Input() currentUser: any;
  @Input() collapsed = false;
  @Output() onToggle = new EventEmitter<void>();
  @Output() onLogout = new EventEmitter<void>();

  // Injection du TenantService
  private tenantService = inject(TenantService);

  // Badges dynamiques
  private badgeCounts = signal<Record<string, number>>({
    pending_surveys: 5,
    notifications: 0,
  });

  // ================================================================
  // COMPUTED - Données du tenant (branding)
  // ================================================================

  /** Nom du tenant */
  tenantName = computed(() => this.tenantService.tenantName());

  /** URL du logo */
  logoUrl = computed(() => this.tenantService.logoUrl());

  /** Couleur primaire */
  primaryColor = computed(() => this.tenantService.primaryColor());

  /** Initiales du tenant (pour logo placeholder) */
  tenantInitials = computed(() => {
    const name = this.tenantName();
    return name.substring(0, 2).toUpperCase();
  });

  /** Gradient pour le logo placeholder */
  logoGradient = computed(() => {
    const primary = this.primaryColor();
    return `linear-gradient(135deg, ${primary}, ${this.darkenColor(primary, 15)})`;
  });

  /** Items du menu depuis le tenant */
  menuItems = computed(() => {
    const items = this.tenantService.mainMenuItems();
    if (items.length === 0) {
      return this.getDefaultMenuItems();
    }
    return items;
  });

  // ================================================================
  // ✅ COMPUTED - XP/LEVEL/POINTS DU TENANT
  // ================================================================

  /** Niveau du tenant */
  tenantLevel = computed(() => this.tenantService.level());

  /** XP du tenant */
  tenantXp = computed(() => this.tenantService.xp());

  /** Points disponibles du tenant */
  tenantAvailablePoints = computed(() => this.tenantService.availablePoints());

  // ================================================================
  // MÉTHODES
  // ================================================================

  getBadgeCount(item: TenantMenuItem): number {
    if (!item.badge?.show || !item.badge?.source) return 0;
    return this.badgeCounts()[item.badge.source] ?? 0;
  }

  getUserInitials(): string {
    if (!this.currentUser) return 'U';
    const f = this.currentUser.firstname?.[0] ?? '';
    const l = this.currentUser.lastname?.[0] ?? '';
    return (f + l || 'U').toUpperCase();
  }

  getUserName(): string {
    if (!this.currentUser) return 'Utilisateur';
    return `${this.currentUser.firstname ?? ''} ${this.currentUser.lastname ?? ''}`.trim();
  }

  /**
   * Assombrir une couleur hex
   */
  private darkenColor(hex: string, percent: number): string {
    const num = parseInt(hex.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.max((num >> 16) - amt, 0);
    const G = Math.max((num >> 8 & 0x00FF) - amt, 0);
    const B = Math.max((num & 0x0000FF) - amt, 0);
    return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
  }

  /**
   * Menu par défaut si le tenant n'est pas encore chargé
   */
  private getDefaultMenuItems(): TenantMenuItem[] {
    return [
      {
        key: 'home',
        label: 'Accueil',
        icon: { name: 'home', active: null, library: 'material', custom: null },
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
        key: 'dashboard',
        label: 'Tableau de bord',
        icon: { name: 'dashboard', active: null, library: 'material', custom: null },
        route: '/dashboard',
        position: 'main',
        sortOrder: 2,
        requireAuth: true,
        dependsOnModule: null,
        minLevel: 0,
        badge: { show: false, source: null },
        style: { color: null, highlight: false }
      },
      {
        key: 'surveys',
        label: 'Sondages',
        icon: { name: 'poll', active: null, library: 'material', custom: null },
        route: '/surveys',
        position: 'main',
        sortOrder: 3,
        requireAuth: true,
        dependsOnModule: 'survey',
        minLevel: 0,
        badge: { show: true, source: 'pending_surveys' },
        style: { color: null, highlight: false }
      },
      {
        key: 'analysis',
        label: 'Analyses',
        icon: { name: 'article', active: null, library: 'material', custom: null },
        route: '/analysis',
        position: 'main',
        sortOrder: 4,
        requireAuth: true,
        dependsOnModule: 'analysis',
        minLevel: 0,
        badge: { show: false, source: null },
        style: { color: null, highlight: false }
      },
      {
        key: 'badges',
        label: 'Mes Badges',
        icon: { name: 'military_tech', active: null, library: 'material', custom: null },
        route: '/rewards/badges',
        position: 'main',
        sortOrder: 5,
        requireAuth: true,
        dependsOnModule: 'badges',
        minLevel: 0,
        badge: { show: false, source: null },
        style: { color: null, highlight: false }
      },
      {
        key: 'payments',
        label: 'Paiements',
        icon: { name: 'account_balance_wallet', active: null, library: 'material', custom: null },
        route: '/payments',
        position: 'main',
        sortOrder: 6,
        requireAuth: true,
        dependsOnModule: 'payments',
        minLevel: 0,
        badge: { show: false, source: null },
        style: { color: null, highlight: false }
      },
      {
        key: 'profile',
        label: 'Mon Profil',
        icon: { name: 'person', active: null, library: 'material', custom: null },
        route: '/profile',
        position: 'main',
        sortOrder: 7,
        requireAuth: true,
        dependsOnModule: null,
        minLevel: 0,
        badge: { show: false, source: null },
        style: { color: null, highlight: false }
      }
    ];
  }
}
