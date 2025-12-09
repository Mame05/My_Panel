// ================================================================
// MOBILE HEADER - AVEC TENANT SERVICE POUR XP/LEVEL/POINTS
// projects/panel-app/src/app/core/components/mobile-header/mobile-header.component.ts
// ================================================================
// ✅ MODIF: Utilise TenantService pour XP/Level/Points au lieu de currentUser
// ================================================================

import { Component, Input, Output, EventEmitter, signal, inject, HostListener, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatBadgeModule } from '@angular/material/badge';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { MatDivider } from '@angular/material/divider';
import { PointsBarComponent } from '../points-bar/points-bar.component';

import { TenantService } from '@services/tenant/tenant.service';

@Component({
  selector: 'panel-mobile-header',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatBadgeModule,
    MatMenuModule,
    MatButtonModule,
    PointsBarComponent,
    MatDivider
  ],
  template: `
    <header class="mobile-header" [class.scrolled]="isScrolled()">
      <div class="header-content safe-top">
        <!-- Logo dynamique depuis le tenant -->
        <div class="header-logo" aria-label="{{ tenantName() }} - Accueil">
          @if (logoUrl()) {
            <img [src]="logoUrl()" [alt]="tenantName()" class="logo-img" />
          } @else {
            <div class="logo-icon" [style.background]="logoGradient()">
              {{ tenantInitials() }}
            </div>
          }
        </div>

        <div class="header-title">
          <h1>{{ getTitle() }}</h1>
          <p class="header-subtitle" *ngIf="getSubtitle()">{{ getSubtitle() }}</p>
        </div>

        <div class="header-actions">
          <!-- Notifications -->
          <button
            mat-icon-button
            class="action-btn"
            [matBadge]="notificationCount()"
            [matBadgeHidden]="!notificationCount()"
            matBadgeColor="warn"
            matBadgeSize="small"
            matBadgeOverlap="false"
            matBadgePosition="above after"
            (click)="openNotifications()"
            aria-label="Notifications">
            <mat-icon>notifications</mat-icon>
          </button>

          <!-- Avatar + badge niveau + menu -->
          <button
            mat-icon-button
            [matMenuTriggerFor]="profileMenu"
            class="action-btn avatar-btn"
            aria-label="Ouvrir le menu profil">

            <div class="avatar avatar-32" [title]="getFullName()">
              <div class="avatar-inner" [class.has-image]="!!currentUser?.avatar_url">
                <img *ngIf="currentUser?.avatar_url" [src]="currentUser?.avatar_url" [alt]="getFullName()" />
                <span *ngIf="!currentUser?.avatar_url" class="initials">{{ getUserInitials() }}</span>
              </div>
              <!-- ✅ MODIFIÉ: Utilise tenantLevel() -->
              <div class="level-badge">Niv. {{ tenantLevel() }}</div>
            </div>
          </button>
        </div>
      </div>

      <panel-points-bar *ngIf="showPointsBar" [user]="currentUser"></panel-points-bar>

      <mat-menu #profileMenu="matMenu" class="profile-menu" xPosition="before" yPosition="below">
        <div class="menu-header">
          <!-- Avatar 48px dans le menu -->
          <div class="avatar avatar-48">
            <div class="avatar-inner" [class.has-image]="!!currentUser?.avatar_url">
              <img *ngIf="currentUser?.avatar_url" [src]="currentUser?.avatar_url" [alt]="getFullName()" />
              <span *ngIf="!currentUser?.avatar_url" class="initials">{{ getUserInitials() }}</span>
            </div>
            <!-- ✅ MODIFIÉ: Utilise tenantLevel() -->
            <div class="level-badge">Niv. {{ tenantLevel() }}</div>
          </div>

          <div class="menu-info">
            <p class="menu-name">{{ getFullName() }}</p>
            <!-- ✅ MODIFIÉ: Utilise tenantLevel() -->
            <p class="menu-level">Niveau {{ tenantLevel() }}</p>
          </div>
        </div>

        <!-- ✅ MODIFIÉ: Utilise tenantXp() et tenantAvailablePoints() -->
        <div class="menu-stats">
          <div class="stat">
            <mat-icon>stars</mat-icon>
            <span>{{ tenantXp() }} XP</span>
          </div>
          <div class="stat">
            <mat-icon>paid</mat-icon>
            <span>{{ formatPoints(tenantAvailablePoints()) }} pts</span>
          </div>
        </div>

        <!-- Menu items conditionnels selon les modules activés -->
        @if (isModuleEnabled('payments')) {
          <button mat-menu-item (click)="navigate('/payments')" class="menu-highlight">
            <mat-icon>account_balance_wallet</mat-icon>
            <span>Mes Paiements</span>
          </button>
        }

        <button mat-menu-item (click)="navigate('/profile')">
          <mat-icon>person</mat-icon>
          <span>Mon profil</span>
        </button>

        @if (isModuleEnabled('badges')) {
          <button mat-menu-item (click)="navigate('/rewards/badges')">
            <mat-icon>military_tech</mat-icon>
            <span>Mes Badges</span>
          </button>
        }

        <button mat-menu-item (click)="navigate('/settings')">
          <mat-icon>settings</mat-icon>
          <span>Paramètres</span>
        </button>

        <mat-divider></mat-divider>

        <button mat-menu-item (click)="logout()" class="menu-danger">
          <mat-icon>logout</mat-icon>
          <span>Déconnexion</span>
        </button>
      </mat-menu>
    </header>
  `,
  styleUrls: ['./mobile-header.component.scss']
})
export class MobileHeaderComponent {
  @Input() currentUser: any;
  @Input() showPointsBar = true;
  @Output() onLogout = new EventEmitter<void>();

  private router = inject(Router);
  private tenantService = inject(TenantService);

  isScrolled = signal(false);
  notificationCount = signal(3);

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
  // LISTENERS
  // ================================================================

  @HostListener('window:scroll')
  onScroll(): void {
    this.isScrolled.set(window.scrollY > 50);
  }

  // ================================================================
  // MÉTHODES
  // ================================================================

  /**
   * Vérifier si un module est activé
   */
  isModuleEnabled(moduleType: string): boolean {
    return this.tenantService.isModuleEnabled(moduleType);
  }

  getTitle(): string {
    const url = this.router.url;
    if (url.includes('/dashboard')) return 'Tableau de bord';
    if (url.includes('/surveys'))   return 'Sondages';
    if (url.includes('/analysis'))  return 'Analyses';
    if (url.includes('/payments'))  return 'Paiements';
    if (url.includes('/profile'))   return 'Profil';
    if (url.includes('/rewards'))   return 'Badges';
    return this.tenantName();
  }

  getSubtitle(): string {
    return this.router.url.includes('/dashboard')
      ? `Bienvenue, ${this.currentUser?.firstname || 'Panéliste'} !`
      : '';
  }

  getUserInitials(): string {
    if (!this.currentUser) return 'U';
    const f = this.currentUser.firstname?.[0]?.toUpperCase() ?? '';
    const l = this.currentUser.lastname?.[0]?.toUpperCase() ?? '';
    const v = (f + l).trim();
    return v.length ? v : 'U';
  }

  getFullName(): string {
    if (!this.currentUser) return 'Utilisateur';
    return `${this.currentUser.firstname ?? ''} ${this.currentUser.lastname ?? ''}`.trim();
  }

  /**
   * Formater les points avec séparateur
   */
  formatPoints(points: number): string {
    return new Intl.NumberFormat('fr-FR').format(points);
  }

  openNotifications(): void {
    this.router.navigate(['/notifications']);
  }

  navigate(path: string): void {
    this.router.navigate([path]);
  }

  logout(): void {
    this.onLogout.emit();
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
}
