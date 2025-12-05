import { Component, Input, Output, EventEmitter, signal, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatBadgeModule } from '@angular/material/badge';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { PointsBarComponent } from '../points-bar/points-bar.component';
import {MatDivider} from '@angular/material/divider';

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
        <div class="header-logo" aria-label="Afrik Survey - Accueil">
         <!-- <div class="logo-icon">AS</div>-->
          <img src="/images/logo_panel_orange.png" alt="Panel Logo" class="app-logo">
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
              <div *ngIf="currentUser?.level" class="level-badge">Niv. {{ currentUser.level }}</div>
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
            <div *ngIf="currentUser?.level" class="level-badge">Niv. {{ currentUser.level }}</div>
          </div>

          <div class="menu-info">
            <p class="menu-name">{{ getFullName() }}</p>
            <p class="menu-level">Niveau {{ currentUser?.level || 1 }}</p>
          </div>
        </div>

        <div class="menu-stats">
          <div class="stat">
            <mat-icon>stars</mat-icon>
            <span>{{ currentUser?.xp || 0 }} XP</span>
          </div>
          <div class="stat">
            <mat-icon>paid</mat-icon>
            <span>{{ currentUser?.available_points || 0 }} pts</span>
          </div>
        </div>

        <!-- ✅ AJOUTÉ : Paiements en premier (action principale) -->
        <button mat-menu-item (click)="navigate('/payments')" class="menu-highlight">
          <mat-icon>account_balance_wallet</mat-icon>
          <span>Mes Paiements</span>
        </button>

        <button mat-menu-item (click)="navigate('/profile')">
          <mat-icon>person</mat-icon>
          <span>Mon profil</span>
        </button>

        <!-- ✅ AJOUTÉ : Mes Badges -->
        <button mat-menu-item (click)="navigate('/rewards/badges')">
          <mat-icon>military_tech</mat-icon>
          <span>Mes Badges</span>
        </button>

        <button mat-menu-item (click)="navigate('/settings')">
          <mat-icon>settings</mat-icon>
          <span>Paramètres</span>
        </button>

        <!-- ✅ Séparateur avant déconnexion -->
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

  isScrolled = signal(false);
  notificationCount = signal(3);

  @HostListener('window:scroll')
  onScroll(): void {
    this.isScrolled.set(window.scrollY > 50);
  }

  getTitle(): string {
    const url = this.router.url;
    if (url.includes('/dashboard')) return 'Tableau de bord';
    if (url.includes('/surveys'))   return 'Sondages';
    if (url.includes('/analysis'))  return 'Analyses';
    if (url.includes('/payments'))  return 'Paiements';  // ✅ AJOUTÉ
    if (url.includes('/profile'))   return 'Profil';
    if (url.includes('/rewards'))   return 'Badges';     // ✅ AJOUTÉ
    return 'Accueil';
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

  openNotifications(): void {
    this.router.navigate(['/notifications']);
  }

  navigate(path: string): void {
    this.router.navigate([path]);
  }

  logout(): void {
    this.onLogout.emit();
  }
}
