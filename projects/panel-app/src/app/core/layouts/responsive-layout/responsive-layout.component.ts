// responsive-layout.component.ts - VERSION CORRIGÉE
import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';

import { AuthService } from '@services/auth/auth.service';
import {MobileHeaderComponent} from '@panel/core/components/mobile-header/mobile-header.component';
import {DesktopSidebarComponent} from '@panel/core/components/desktop-sidebar/desktop-sidebar.component';
import {BottomNavigationComponent} from '@panel/core/components/bottom-navigation/bottom-navigation.component';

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

  currentUser = this.authService.currentUser;
  private currentRoute = '';

  // Signals simples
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
  }

  ngOnDestroy(): void {
    if (this.resizeListener) {
      window.removeEventListener('resize', this.resizeListener);
    }
  }

  private onResize(): void {
    this.checkScreenSize();
  }

  private checkScreenSize(): void {
    const width = window.innerWidth;
    const wasDesktop = this.isDesktop();
    const isNowDesktop = width >= 1024;

    // Only update if changed
    if (wasDesktop !== isNowDesktop) {
      this.isDesktop.set(isNowDesktop);

      // Auto-collapse sidebar on small desktop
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

  handleLogout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }
}
