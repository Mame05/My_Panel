// ================================================================
// RESPONSIVE LAYOUT - VERSION CORRIGÉE
// projects/panel-app/src/app/core/layouts/responsive-layout/responsive-layout.component.ts
// ================================================================
// ✅ AJOUT: Charge le balance du tenant au démarrage
// ✅ AJOUT: Clear le balance au logout
// ================================================================

import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { Router, NavigationEnd } from '@angular/router';
import { filter, switchMap } from 'rxjs/operators';

import { AuthService } from '@services/auth/auth.service';
import { TenantService } from '@services/tenant/tenant.service';  // ✅ AJOUT
import { MobileHeaderComponent } from '@panel/core/components/mobile-header/mobile-header.component';
import { DesktopSidebarComponent } from '@panel/core/components/desktop-sidebar/desktop-sidebar.component';
import { BottomNavigationComponent } from '@panel/core/components/bottom-navigation/bottom-navigation.component';

@Component({
  selector: 'panel-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    MobileHeaderComponent,
    DesktopSidebarComponent,
    BottomNavigationComponent
  ],
  template: `
    <div class="responsive-layout" [class.desktop]="isDesktop()">

      <!-- Mobile/Tablet Header (< 1024px) -->
      <panel-mobile-header
        *ngIf="!isDesktop()"
        [currentUser]="currentUser"
        [showPointsBar]="shouldShowPointsBar()"
        (onLogout)="handleLogout()">
      </panel-mobile-header>

      <!-- Desktop Sidebar (>= 1024px) -->
      <panel-desktop-sidebar
        *ngIf="isDesktop()"
        [currentUser]="currentUser"
        [collapsed]="sidebarCollapsed()"
        (onToggle)="toggleSidebar()"
        (onLogout)="handleLogout()">
      </panel-desktop-sidebar>

      <!-- Main Content -->
      <main class="main-content"
            [class.has-sidebar]="isDesktop()"
            [class.sidebar-collapsed]="isDesktop() && sidebarCollapsed()"
            [class.has-points-bar]="!isDesktop() && shouldShowPointsBar()">
        <router-outlet></router-outlet>
      </main>

      <!-- Bottom Navigation (Mobile/Tablet only) -->
      <panel-bottom-navigation
        *ngIf="!isDesktop()"
        [hideNav]="shouldHideBottomNav()">
      </panel-bottom-navigation>
    </div>
  `,
  styleUrls: ['./responsive-layout.component.scss']
})
export class ResponsiveLayoutComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private authService = inject(AuthService);
  private tenantService = inject(TenantService);  // ✅ AJOUT

  currentUser = this.authService.currentUser;
  private currentRoute = '';

  sidebarCollapsed = signal(false);
  isDesktop = signal(false);

  private resizeListener: any;

  ngOnInit(): void {
    // Check initial screen size
    this.checkScreenSize();

    // Listen to window resize
    this.resizeListener = this.onResize.bind(this);
    window.addEventListener('resize', this.resizeListener);

    // Listen to route changes
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: NavigationEnd) => {
      this.currentRoute = event.url;
    });

    // ✅ AJOUT: Charger le balance du tenant au démarrage
    this.loadTenantBalance();
  }

  ngOnDestroy(): void {
    if (this.resizeListener) {
      window.removeEventListener('resize', this.resizeListener);
    }
  }

  /**
   * ✅ NOUVEAU: Charger le balance du tenant
   * S'assure que la config tenant est chargée d'abord
   */
  private loadTenantBalance(): void {
    if (this.tenantService.loaded()) {
      // Config déjà chargée, charger le balance
      this.tenantService.loadBalance().subscribe();
    } else {
      // Charger la config d'abord, puis le balance
      this.tenantService.loadConfig().pipe(
        switchMap(() => this.tenantService.loadBalance())
      ).subscribe();
    }
  }

  private onResize(): void {
    this.checkScreenSize();
  }

  private checkScreenSize(): void {
    const width = window.innerWidth;
    const wasDesktop = this.isDesktop();
    const isNowDesktop = width >= 1024;

    if (wasDesktop !== isNowDesktop) {
      this.isDesktop.set(isNowDesktop);

      if (isNowDesktop && width < 1280) {
        this.sidebarCollapsed.set(true);
      }
    }
  }

  shouldShowPointsBar(): boolean {
    return !this.currentRoute.includes('/surveys/take') &&
      !this.currentRoute.includes('/auth');
  }

  shouldHideBottomNav(): boolean {
    return this.currentRoute.includes('/surveys/take');
  }

  toggleSidebar(): void {
    this.sidebarCollapsed.update(v => !v);
  }

  /**
   * ✅ MODIFIÉ: Clear le balance au logout
   */
  handleLogout(): void {
    // Clear le balance du tenant avant de déconnecter
    this.tenantService.clearBalance();

    this.authService.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }
}
