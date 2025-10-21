// bottom-navigation.component.ts - AVEC FAB BADGES
import { Component, Input, HostListener, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatBadgeModule } from '@angular/material/badge';
import { MatRippleModule } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';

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
      <a
        *ngFor="let item of navItems"
        [routerLink]="item.path"
        routerLinkActive="active"
        [routerLinkActiveOptions]="{ exact: item.path === '/dashboard' }"
        class="nav-item"
        matRipple>

        <mat-icon
          [matBadge]="item.badge"
          [matBadgeHidden]="!item.badge"
          matBadgeColor="warn"
          matBadgeSize="small">
          {{ item.icon }}
        </mat-icon>

        <span class="nav-label">{{ item.label }}</span>
      </a>

      <!-- ✅ FAB Central pour Mes Badges -->
      <button
        mat-fab
        color="primary"
        class="fab-button"
        [routerLink]="['/rewards/badges']"
        aria-label="Mes Badges">
        <mat-icon>military_tech</mat-icon>
      </button>
    </nav>

    <div class="safe-area-bottom"></div>
  `,
  styleUrls: ['./bottom-navigation.component.scss']
})
export class BottomNavigationComponent {
  @Input() hideNav = false;

  private lastScrollY = 0;
  shouldHide = signal(false);

  navItems = [
    { path: '/dashboard', icon: 'home',       label: 'Accueil' },
    { path: '/surveys',   icon: 'poll',       label: 'Sondages', badge: 5 },
    // ✅ FAB Badges au centre (pas dans la liste)
    { path: '/analysis',  icon: 'article',    label: 'Analyses' },
    {
      path: '/payments',
      icon: 'account_balance_wallet',
      label: 'Paiements'
    },
  ];

  @HostListener('window:scroll')
  onScroll(): void {
    const currentY = window.scrollY;
    this.shouldHide.set(currentY > this.lastScrollY && currentY > 100);
    this.lastScrollY = currentY;
  }
}
