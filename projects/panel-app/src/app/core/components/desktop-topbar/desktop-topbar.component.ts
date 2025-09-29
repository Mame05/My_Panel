import { Component, Input, Output, EventEmitter, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatBadgeModule } from '@angular/material/badge';
import { MatMenuModule } from '@angular/material/menu';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';


@Component({
  selector: 'panel-desktop-topbar',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    MatButtonModule,
    MatBadgeModule,
    MatMenuModule,
    MatInputModule,
    MatFormFieldModule
  ],
  template: `
    <header class="desktop-topbar" [style.marginLeft.px]="sidebarWidth">
      <div class="topbar-inner">
        <div class="left">
          <button mat-icon-button class="toggle" (click)="onToggleSidebar.emit()" aria-label="Basculer la barre latérale">
            <mat-icon>{{ collapsed ? 'menu' : 'menu_open' }}</mat-icon>
          </button>

          <h1 class="page-title">{{ getTitle() }}</h1>
        </div>

        <div class="center">
          <!-- Optionnel: barre de recherche locale -->
          <mat-form-field appearance="outline" class="search-field" *ngIf="showSearch">
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="q" placeholder="Rechercher…" (keyup.enter)="onSearch()">
          </mat-form-field>
        </div>

        <div class="right">
          <button mat-icon-button class="action" [matBadge]="notifCount()" [matBadgeHidden]="!notifCount()" matBadgeColor="warn" matBadgeSize="small" matBadgeOverlap="false" matBadgePosition="above after" aria-label="Notifications" (click)="goNotifications()">
            <mat-icon>notifications</mat-icon>
          </button>

          <button mat-icon-button [matMenuTriggerFor]="profile" class="avatar-btn" aria-label="Menu profil">
            <div class="avatar">{{ initials() }}</div>
          </button>
          <mat-menu #profile="matMenu" class="profile-menu">
            <button mat-menu-item (click)="go('/profile')"><mat-icon>person</mat-icon><span>Mon profil</span></button>
            <button mat-menu-item (click)="go('/settings')"><mat-icon>settings</mat-icon><span>Paramètres</span></button>
            <button mat-menu-item (click)="onLogout.emit()"><mat-icon>logout</mat-icon><span>Déconnexion</span></button>
          </mat-menu>
        </div>
      </div>
    </header>
  `,
  styleUrls: ['./desktop-topbar.component.scss']
})
export class DesktopTopbarComponent {
  @Input() currentUser: any;
  @Input() collapsed = false;
  @Input() sidebarWidth = 260;        // 260 ou 80 selon l’état
  @Input() showSearch = true;

  @Output() onToggleSidebar = new EventEmitter<void>();
  @Output() onLogout = new EventEmitter<void>();

  private router = inject(Router);
  q = '';
  notifCount = signal(3);

  getTitle(): string {
    const url = this.router.url;
    if (url.includes('/dashboard')) return 'Tableau de bord';
    if (url.includes('/surveys'))   return 'Sondages';
    if (url.includes('/rewards'))   return 'Récompenses';
    if (url.includes('/profile'))   return 'Profil';
    return 'Afrik Survey';
  }

  initials(): string {
    if (!this.currentUser) return 'U';
    const f = this.currentUser.firstname?.[0]?.toUpperCase() ?? '';
    const l = this.currentUser.lastname?.[0]?.toUpperCase() ?? '';
    return (f + l) || 'U';
  }

  onSearch(): void {
    if (!this.q?.trim()) return;
    // route de recherche à adapter
    this.router.navigate(['/search'], { queryParams: { q: this.q.trim() } });
  }

  goNotifications(): void { this.router.navigate(['/notifications']); }
  go(path: string): void { this.router.navigate([path]); }
}
