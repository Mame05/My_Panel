// ================================================================
// HEADER COMPONENT MODERNE - MATERIAL + CSS UNIQUEMENT
// ================================================================
// Fichier: projects/admin-app/src/app/layout/components/header/header.component.ts

import { Component, Input, Output, EventEmitter, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { filter } from 'rxjs/operators';

import { AuthService, User } from '../../../../../../shared-services/src/lib/auth/auth.service';

@Component({
  selector: 'admin-header',
  standalone: true,
  imports: [
    CommonModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatBadgeModule,
    MatTooltipModule,
    MatDividerModule
  ],
  template: `
    <mat-toolbar class="header-toolbar">

      <!-- Gradient overlay moderne -->
      <div class="header-background"></div>

      <!-- Pattern texture subtile -->
      <div class="pattern-texture"></div>

      <!-- Shimmer effect moderne -->
      <div class="shimmer-overlay"></div>

      <div class="header-content">

        <!-- Left Section -->
        <div class="header-left">

          <!-- Menu Toggle Ultra Moderne -->
          <button
            mat-icon-button
            (click)="toggleSidebar()"
            class="menu-toggle-btn glass-button">
            <mat-icon>{{ sidebarCollapsed ? 'menu' : 'menu_open' }}</mat-icon>
          </button>

          <!-- Page Info avec animations -->
          <div class="page-info">
            <div class="page-icon-wrapper">
              <mat-icon class="page-icon">{{ getCurrentPageIcon() }}</mat-icon>
            </div>
            <div class="page-text">
              <h1 class="page-title">{{ pageTitle }}</h1>
              <div class="page-subtitle">{{ getPageSubtitle() }}</div>
            </div>
          </div>

        </div>

        <!-- Center Section - Live Stats (desktop only) -->
        <div class="header-center">

          <!-- Stat 1 -->
          <div class="stat-item">
            <div class="glass-pill">
              <div class="stat-content">
                <div class="online-indicator"></div>
                <span class="stat-value">{{ onlineUsers }}</span>
                <span class="stat-label">en ligne</span>
              </div>
            </div>
          </div>

          <!-- Divider -->
          <div class="stat-divider"></div>

          <!-- Stat 2 -->
          <div class="stat-item">
            <div class="glass-pill">
              <div class="stat-content">
                <mat-icon class="stat-icon">trending_up</mat-icon>
                <span class="stat-value">{{ activeSurveys }}</span>
                <span class="stat-label">actifs</span>
              </div>
            </div>
          </div>

        </div>

        <!-- Right Section -->
        <div class="header-right">

          <!-- Search Button Moderne -->
          <button
            mat-icon-button
            class="action-btn glass-button"
            matTooltip="Recherche globale"
            matTooltipPosition="below">
            <mat-icon>search</mat-icon>
          </button>

          <!-- Command Palette -->
          <button
            class="command-palette-btn glass-button"
            matTooltip="Commande rapide (Ctrl+K)"
            matTooltipPosition="below">
            <mat-icon class="cmd-icon">terminal</mat-icon>
            <span class="cmd-text">⌘K</span>
          </button>

          <!-- Notifications Ultra Moderne -->
          <button
            mat-icon-button
            [matMenuTriggerFor]="notificationsMenu"
            class="action-btn glass-button notifications-btn"
            matTooltip="Notifications"
            matTooltipPosition="below">
            <mat-icon>notifications</mat-icon>

            <!-- Badge moderne avec animation -->
            <span class="notification-badge" *ngIf="notificationCount > 0">
              <span class="badge-ping"></span>
              <span class="badge-content">{{ notificationCount }}</span>
            </span>
          </button>

          <!-- Panel Interface Link -->
          <button
            mat-icon-button
            (click)="openPanelInterface()"
            class="action-btn glass-button"
            matTooltip="Interface Panéliste"
            matTooltipPosition="below">
            <mat-icon>dashboard</mat-icon>
          </button>

          <!-- Divider -->
          <div class="header-divider"></div>

          <!-- User Menu Ultra Moderne -->
          <button
            mat-button
            [matMenuTriggerFor]="userMenu"
            class="user-menu-trigger glass-button">
            <div class="user-menu-content">

              <!-- User Avatar avec gradient -->
              <div class="user-avatar-wrapper">
                <div class="user-avatar">
                  {{ getInitials(currentUser) }}
                </div>
                <!-- Status dot -->
                <div class="status-dot"></div>
              </div>

              <!-- User Info (desktop) -->
              <div class="user-info">
                <div class="user-name">{{ getFirstName(currentUser) }}</div>
                <div class="user-role">
                  <span class="role-dot"></span>
                  {{ currentUser?.role?.name }}
                </div>
              </div>

              <!-- Dropdown Icon -->
              <mat-icon class="dropdown-icon">expand_more</mat-icon>
            </div>
          </button>

        </div>

      </div>
    </mat-toolbar>

    <!-- USER MENU MODERNE -->
    <mat-menu #userMenu="matMenu" class="user-menu-modern" xPosition="before">

      <!-- Menu Header avec gradient -->
      <div class="menu-header">
        <div class="menu-header-content">
          <div class="user-avatar-large">
            {{ getInitials(currentUser) }}
          </div>
          <div class="user-details">
            <div class="user-full-name">{{ getFullName(currentUser) }}</div>
            <div class="user-email">{{ currentUser?.email }}</div>
            <div class="user-badges">
              <span class="role-badge">{{ currentUser?.role?.name }}</span>
              <span class="status-badge">
                <div class="status-indicator"></div>
                Actif
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Menu Items -->
      <div class="menu-items">
        <button mat-menu-item class="menu-item-modern">
          <mat-icon class="menu-item-icon">person</mat-icon>
          <span class="menu-item-label">Mon Profil</span>
          <mat-icon class="menu-item-arrow">arrow_forward</mat-icon>
        </button>

        <button mat-menu-item class="menu-item-modern">
          <mat-icon class="menu-item-icon">settings</mat-icon>
          <span class="menu-item-label">Paramètres</span>
          <mat-icon class="menu-item-arrow">arrow_forward</mat-icon>
        </button>

        <button mat-menu-item class="menu-item-modern">
          <mat-icon class="menu-item-icon help">help_outline</mat-icon>
          <span class="menu-item-label">Aide & Support</span>
          <span class="menu-item-badge">Nouveau</span>
        </button>

        <mat-divider class="menu-divider"></mat-divider>

        <button mat-menu-item class="menu-item-modern">
          <mat-icon class="menu-item-icon">dark_mode</mat-icon>
          <span class="menu-item-label">Mode sombre</span>
          <mat-icon class="menu-item-toggle">toggle_off</mat-icon>
        </button>

        <mat-divider class="menu-divider"></mat-divider>

        <button mat-menu-item (click)="logout()" class="menu-item-modern logout-item">
          <mat-icon class="menu-item-icon logout">logout</mat-icon>
          <span class="menu-item-label">Déconnexion</span>
        </button>
      </div>
    </mat-menu>

    <!-- NOTIFICATIONS MENU MODERNE -->
    <mat-menu #notificationsMenu="matMenu" class="notifications-menu-modern" xPosition="before">

      <!-- Header -->
      <div class="notifications-header">
        <div class="notifications-header-content">
          <div class="notifications-title-section">
            <h3 class="notifications-title">Notifications</h3>
            <span class="notifications-count">{{ notificationCount }} nouvelles</span>
          </div>
          <div class="notifications-actions">
            <button mat-icon-button class="notification-action-btn">
              <mat-icon>settings</mat-icon>
            </button>
            <button mat-icon-button class="notification-action-btn">
              <mat-icon>done_all</mat-icon>
            </button>
          </div>
        </div>
      </div>

      <!-- Notifications List -->
      <div class="notifications-list">

        <!-- Notification Critical -->
        <div class="notification-item critical">
          <div class="notification-decoration"></div>
          <div class="notification-content">
            <div class="notification-main">
              <div class="notification-icon critical">
                <mat-icon>warning</mat-icon>
              </div>
              <div class="notification-text">
                <div class="notification-title">Alerte sécurité</div>
                <div class="notification-message">Tentative de connexion suspecte détectée depuis une nouvelle localisation</div>
                <div class="notification-footer">
                  <span class="notification-time">
                    <mat-icon>schedule</mat-icon>
                    Il y a 5 min
                  </span>
                  <button class="notification-action">Voir détails →</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Notification Success -->
        <div class="notification-item success">
          <div class="notification-content">
            <div class="notification-main">
              <div class="notification-icon success">
                <mat-icon>check_circle</mat-icon>
              </div>
              <div class="notification-text">
                <div class="notification-title">Sondage terminé</div>
                <div class="notification-message">"Étude de marché Q4" a collecté 1,250 réponses avec succès</div>
                <div class="notification-footer">
                  <span class="notification-time">
                    <mat-icon>schedule</mat-icon>
                    Il y a 2 heures
                  </span>
                  <button class="notification-action">Voir rapport →</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Notification Info -->
        <div class="notification-item info">
          <div class="notification-content">
            <div class="notification-main">
              <div class="notification-icon info">
                <mat-icon>people</mat-icon>
              </div>
              <div class="notification-text">
                <div class="notification-title">Nouveaux utilisateurs</div>
                <div class="notification-message">45 nouvelles inscriptions aujourd'hui (+12% vs hier)</div>
                <div class="notification-avatars">
                  <div class="avatar-stack">
                    <div class="mini-avatar primary"></div>
                    <div class="mini-avatar success"></div>
                    <div class="mini-avatar info"></div>
                    <div class="mini-avatar more">+42</div>
                  </div>
                </div>
                <span class="notification-time single">
                  <mat-icon>schedule</mat-icon>
                  Il y a 4 heures
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>

      <!-- Footer -->
      <div class="notifications-footer">
        <button class="notifications-view-all-btn">
          <mat-icon>visibility</mat-icon>
          Voir toutes les notifications
        </button>
      </div>

    </mat-menu>
  `,
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent implements OnInit {
  @Input() currentUser: User | null = null;
  @Input() sidebarCollapsed = false;
  @Input() notificationCount = 3;
  @Input() totalUsers = 6102;
  @Input() activeSurveys = 42;
  @Input() onlineUsers = 284;

  @Output() sidebarToggle = new EventEmitter<void>();
  @Output() userLogout = new EventEmitter<void>();

  private router = inject(Router);
  private authService = inject(AuthService);

  pageTitle = 'Dashboard Administration';

  ngOnInit(): void {
    // Écouter les changements de route pour mettre à jour le titre
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.updatePageTitle();
    });

    // Initialiser le titre
    this.updatePageTitle();
  }

  private updatePageTitle(): void {
    const url = this.router.url;
    if (url.includes('/users')) this.pageTitle = 'Gestion Utilisateurs';
    else if (url.includes('/surveys')) this.pageTitle = 'Gestion Sondages';
    else if (url.includes('/social')) this.pageTitle = 'Social & Communauté';
    else if (url.includes('/analytics')) this.pageTitle = 'Analytics & Rapports';
    else if (url.includes('/payments')) this.pageTitle = 'Paiements & Récompenses';
    else if (url.includes('/rbac')) this.pageTitle = 'Sécurité & Permissions';
    else if (url.includes('/settings')) this.pageTitle = 'Paramètres Système';
    else this.pageTitle = 'Dashboard Administration';
  }

  getCurrentPageIcon(): string {
    const url = this.router.url;
    if (url.includes('/users')) return 'people';
    if (url.includes('/surveys')) return 'poll';
    if (url.includes('/social')) return 'forum';
    if (url.includes('/analytics')) return 'analytics';
    if (url.includes('/payments')) return 'payment';
    if (url.includes('/rbac')) return 'security';
    if (url.includes('/settings')) return 'settings';
    return 'dashboard';
  }

  getPageSubtitle(): string {
    const url = this.router.url;
    if (url.includes('/users')) return 'Gérez vos utilisateurs et panélistes';
    if (url.includes('/surveys')) return 'Créez et gérez vos sondages';
    if (url.includes('/social')) return 'Modération et engagement communautaire';
    if (url.includes('/analytics')) return 'Statistiques et rapports détaillés';
    if (url.includes('/payments')) return 'Suivi des paiements et récompenses';
    if (url.includes('/rbac')) return 'Gestion des permissions et rôles';
    if (url.includes('/settings')) return 'Configuration système';
    return 'Vue d\'ensemble de votre plateforme';
  }

  getFullName(user: User | null): string {
    return this.authService.getFullName(user || undefined);
  }

  getFirstName(user: User | null): string {
    return user?.firstname || 'Admin';
  }

  getInitials(user: User | null): string {
    if (!user) return 'AS';
    const firstname = user.firstname?.[0]?.toUpperCase() || '';
    const lastname = user.lastname?.[0]?.toUpperCase() || '';
    return firstname + lastname || 'AS';
  }

  toggleSidebar(): void {
    this.sidebarToggle.emit();
  }

  openPanelInterface(): void {
    window.open('http://localhost:4200/dashboard', '_blank');
  }

  logout(): void {
    this.userLogout.emit();
  }
}
