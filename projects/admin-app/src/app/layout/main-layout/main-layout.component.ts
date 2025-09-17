// ================================================================
// MAIN LAYOUT COMPONENT OPTIMISÉ - AVEC SIDEBAR MODERNE
// ================================================================
// Fichier: projects/admin-app/src/app/layout/main-layout/main-layout.component.ts

import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterModule, Router, NavigationEnd } from '@angular/router';
import { filter, map } from 'rxjs/operators';

// Material Imports
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';

import { AuthService } from '../../../../../shared-services/src/lib/auth/auth.service';
import { SidebarComponent } from '@admin/layout/components/sidebar/sidebar.component';
import { HeaderComponent } from '@admin/layout/components/header/header.component';

@Component({
  selector: 'admin-main-layout', // Gardez ce sélecteur comme dans votre app.html
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterModule,
    MatToolbarModule,
    MatSidenavModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatBadgeModule,
    MatDividerModule,
    MatTooltipModule,
    SidebarComponent,
    HeaderComponent
  ],
  template: `
    <div class="layout-container">
      <div class="layout-wrapper">

        <!-- Sidebar Ultra Moderne -->
        <admin-sidebar
          [collapsed]="sidebarCollapsed()"
          (toggleCollapsed)="toggleSidebar()"
          class="sidebar-section">
        </admin-sidebar>

        <!-- Main Content Area -->
        <div class="main-area" [class.main-expanded]="sidebarCollapsed()">

          <!-- Header Ultra Moderne -->
          <admin-header
            [currentUser]="authService.currentUser"
            [sidebarCollapsed]="sidebarCollapsed()"
            [notificationCount]="3"
            [onlineUsers]="284"
            [activeSurveys]="42"
            (sidebarToggle)="toggleSidebar()"
            (userLogout)="logout()">
          </admin-header>

          <!-- Page Content -->
          <main class="page-content">
            <div class="content-wrapper">
              <!-- Content projeté ici -->
              <ng-content></ng-content>
              <!-- OU router-outlet selon votre architecture -->
              <router-outlet></router-outlet>
            </div>
          </main>

        </div>
      </div>
    </div>

    <!-- Quick Actions Menu -->
    <mat-menu #quickMenu="matMenu" class="quick-menu">
      <button mat-menu-item routerLink="/users/new">
        <mat-icon>person_add</mat-icon>
        <span>Nouvel utilisateur</span>
      </button>
      <button mat-menu-item routerLink="/surveys/new">
        <mat-icon>add_circle</mat-icon>
        <span>Nouveau sondage</span>
      </button>
      <mat-divider></mat-divider>
      <button mat-menu-item>
        <mat-icon>upload</mat-icon>
        <span>Importer données</span>
      </button>
      <button mat-menu-item>
        <mat-icon>file_download</mat-icon>
        <span>Exporter rapport</span>
      </button>
    </mat-menu>

    <!-- User Menu -->
    <mat-menu #userMenu="matMenu" class="user-menu">
      <div class="user-menu-header">
        <div class="user-avatar-large">AU</div>
        <div class="user-details">
          <div class="user-name">Admin User</div>
          <div class="user-email">admin@afriksurvey.com</div>
        </div>
      </div>
      <mat-divider></mat-divider>
      <button mat-menu-item>
        <mat-icon>person</mat-icon>
        <span>Mon profil</span>
      </button>
      <button mat-menu-item>
        <mat-icon>settings</mat-icon>
        <span>Paramètres</span>
      </button>
      <button mat-menu-item>
        <mat-icon>help_outline</mat-icon>
        <span>Aide</span>
      </button>
      <mat-divider></mat-divider>
      <button mat-menu-item class="logout-item" (click)="logout()">
        <mat-icon>logout</mat-icon>
        <span>Déconnexion</span>
      </button>
    </mat-menu>
  `,
  styleUrls: ['./main-layout.component.scss']
})
export class MainLayoutComponent {

  // Signals pour l'état
  sidebarCollapsed = signal(false);

  constructor(private router: Router, public authService: AuthService) {}

  toggleSidebar(): void {
    this.sidebarCollapsed.update(collapsed => !collapsed);
  }

  getCurrentPageTitle(): string {
    // Logique pour récupérer le titre basé sur la route actuelle
    const url = this.router.url;

    if (url.includes('/users')) return 'Utilisateurs';
    if (url.includes('/surveys')) return 'Sondages';
    if (url.includes('/reports')) return 'Rapports';
    if (url.includes('/settings')) return 'Paramètres';
    if (url.includes('/dashboard')) return 'Tableau de bord';

    return 'Administration';
  }

  logout(): void {
    // TODO: Implémenter la logique de déconnexion
    // this.authService.logout();
    this.router.navigate(['/login']);
  }
}
