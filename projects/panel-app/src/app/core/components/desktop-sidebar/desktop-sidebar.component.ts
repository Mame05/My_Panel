import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatRippleModule } from '@angular/material/core';
import { MatBadgeModule } from '@angular/material/badge';

interface MenuItem {
  path: string;
  icon: string;
  label: string;
  badge?: number;
}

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
        <div class="logo" routerLink="/dashboard">
          <!-- Grand logo (si NON collapsed) -->
          <img *ngIf="!collapsed" src="/images/logo_panel_orange.png" alt="Panel Logo" class="app-logo"> 
          <!-- <span class="logo-text" *ngIf="!collapsed">Afrik Survey</span> -->
          <!-- Petit logo / Initiales (si collapsed) -->
          <img *ngIf="collapsed" src="/images/logo-mini.png" alt="Small Logo" class="app-logo-mini">
        </div>
        <button mat-icon-button (click)="onToggle.emit()" class="toggle-btn" aria-label="Basculer la barre latérale">
          <mat-icon>{{ collapsed ? 'menu' : 'menu_open' }}</mat-icon>
        </button>
      </div>

      <!-- User -->
      <div class="user-section">
        <!-- Avatar + badge niveau -->
        <div class="avatar avatar-40" [matTooltip]="collapsed ? getUserName() : ''" matTooltipPosition="right">
          <div class="avatar-inner" [class.has-image]="!!currentUser?.avatar_url">
            <img *ngIf="currentUser?.avatar_url" [src]="currentUser?.avatar_url" [alt]="getUserName()" />
            <span *ngIf="!currentUser?.avatar_url" class="initials">{{ getUserInitials() }}</span>
          </div>
          <div *ngIf="currentUser?.level" class="level-badge">Niv. {{ currentUser.level }}</div>
        </div>

        <div class="user-info" *ngIf="!collapsed">
          <p class="user-name">{{ getUserName() }}</p>
          <p class="user-level">Niveau {{ currentUser?.level || 1 }}</p>
        </div>
      </div>

      <!-- Stats -->
<!--      <div class="stats-section" *ngIf="!collapsed">-->
<!--        <div class="stat-item">-->
<!--          <mat-icon>paid</mat-icon><span>{{ currentUser?.available_points || 0 }} pts</span>-->
<!--        </div>-->
<!--        <div class="stat-item">-->
<!--          <mat-icon>stars</mat-icon><span>{{ currentUser?.xp || 0 }} XP</span>-->
<!--        </div>-->
<!--      </div>-->

      <!-- Nav -->
      <nav class="sidebar-nav">
        <a
          *ngFor="let item of menuItems; trackBy: trackByPath"
          [routerLink]="item.path"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: item.path === '/dashboard' }"
          class="nav-item"
          matRipple
          [matTooltip]="collapsed ? item.label : ''"
          matTooltipPosition="right">

          <mat-icon
            [matBadge]="item.badge"
            [matBadgeHidden]="!item.badge || !collapsed"
            matBadgeOverlap="false"
            matBadgePosition="above after"
            matBadgeSize="small">
            {{ item.icon }}
          </mat-icon>

          <span class="nav-label" *ngIf="!collapsed">{{ item.label }}</span>
          <span class="nav-badge" *ngIf="item.badge && !collapsed">{{ item.badge }}</span>
        </a>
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

  menuItems: MenuItem[] = [
    { path: '/dashboard',      icon: 'dashboard',      label: 'Tableau de bord' },
    { path: '/home',           icon: 'home',           label: 'Accueil' },
    { path: '/surveys',        icon: 'poll',           label: 'Sondages',   badge: 5 },
    { path: '/analysis',       icon: 'article',        label: 'Analyses' },
    { path: '/rewards/badges', icon: 'military_tech',  label: 'Mes Badges' },
    { path: '/payments',       icon: 'account_balance_wallet', label: 'Paiements' },
    { path: '/profile',        icon: 'person',         label: 'Mon Profil' },
  ];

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

  trackByPath = (_: number, item: MenuItem) => item.path;
}
