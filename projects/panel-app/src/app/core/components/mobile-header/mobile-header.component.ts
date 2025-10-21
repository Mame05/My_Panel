// components/mobile-header/mobile-header.component.ts
import { Component, Input, Output, EventEmitter, signal, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatBadgeModule } from '@angular/material/badge';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { PointsBarComponent } from '../points-bar/points-bar.component';

@Component({
  selector: 'panel-mobile-header',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatBadgeModule,
    MatMenuModule,
    MatButtonModule,
    PointsBarComponent
  ],
  template: `
    <header class="mobile-header" [class.scrolled]="isScrolled()">
      <div class="header-content safe-top">
        <div class="header-logo" aria-label="Afrik Survey - Accueil">
          <div class="logo-icon">AS</div>
        </div>

        <div class="header-title">
          <h1>{{ getTitle() }}</h1>
          <p class="header-subtitle" *ngIf="getSubtitle()">{{ getSubtitle() }}</p>
        </div>

        <div class="header-actions">
          <!-- Notifications avec badge bien positionné -->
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

          <!-- Avatar + menu -->
          <button
            mat-icon-button
            [matMenuTriggerFor]="profileMenu"
            class="action-btn"
            aria-label="Ouvrir le menu profil">
            <div class="user-avatar">{{ getUserInitials() }}</div>
          </button>
        </div>
      </div>

      <panel-points-bar *ngIf="showPointsBar" [user]="currentUser"></panel-points-bar>

      <mat-menu #profileMenu="matMenu" class="profile-menu">
        <div class="menu-header">
          <div class="menu-avatar">{{ getUserInitials() }}</div>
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

        <button mat-menu-item (click)="navigate('/profile')">
          <mat-icon>person</mat-icon><span>Mon profil</span>
        </button>
        <button mat-menu-item (click)="navigate('/settings')">
          <mat-icon>settings</mat-icon><span>Paramètres</span>
        </button>
        <button mat-menu-item (click)="logout()">
          <mat-icon>logout</mat-icon><span>Déconnexion</span>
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
    // ✅ NOUVEAU : Titre Analyses
    if (url.includes('/analysis'))  return 'Analyses';
    if (url.includes('/profile'))   return 'Profil';
    return 'Afrik Survey';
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
