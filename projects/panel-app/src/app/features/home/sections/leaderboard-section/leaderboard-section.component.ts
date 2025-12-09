// ================================================================
// LEADERBOARD SECTION COMPONENT
// projects/panel-app/src/app/features/home/sections/leaderboard-section/leaderboard-section.component.ts
// ================================================================

import {
  Component,
  Input,
  OnInit,
  inject,
  signal,
  computed,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatRippleModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HttpClient } from '@angular/common/http';

import { TenantService } from '@services/tenant/tenant.service';
import {AuthService} from '@services/auth/auth.service';
import {environment} from '@env/admin';


interface LeaderboardEntry {
  rank: number;
  userId: number;
  firstname: string;
  lastname: string;
  avatarUrl?: string;
  xp: number;
  level: number;
  isCurrentUser?: boolean;
}

@Component({
  selector: 'app-leaderboard-section',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatIconModule,
    MatRippleModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <section class="leaderboard-section">
      <!-- Header -->
      <div class="section-header">
        <h3 class="section-title">
          <mat-icon>emoji_events</mat-icon>
          {{ title }}
        </h3>
        @if (showViewAll && entries().length > 0) {
          <a routerLink="/leaderboard" class="view-all">
            Voir tout
            <mat-icon>chevron_right</mat-icon>
          </a>
        }
      </div>

      <!-- Loading -->
      @if (isLoading()) {
        <div class="loading-state">
          <mat-spinner diameter="32"></mat-spinner>
        </div>
      }

      <!-- Leaderboard List -->
      @else if (entries().length > 0) {
        <div class="leaderboard-list">
          @for (entry of entries(); track entry.userId) {
            <div
              class="leaderboard-entry"
              [class.top-3]="entry.rank <= 3"
              [class.current-user]="entry.isCurrentUser"
              [class.rank-1]="entry.rank === 1"
              [class.rank-2]="entry.rank === 2"
              [class.rank-3]="entry.rank === 3"
            >
              <!-- Rank -->
              <div class="entry-rank">
                @if (entry.rank <= 3) {
                  <mat-icon class="trophy">{{ getTrophyIcon(entry.rank) }}</mat-icon>
                } @else {
                  <span>{{ entry.rank }}</span>
                }
              </div>

              <!-- Avatar -->
              <div class="entry-avatar">
                @if (entry.avatarUrl) {
                  <img [src]="entry.avatarUrl" [alt]="entry.firstname" />
                } @else {
                  <div class="avatar-placeholder">
                    {{ getInitials(entry) }}
                  </div>
                }
              </div>

              <!-- Info -->
              <div class="entry-info">
                <span class="entry-name">
                  {{ entry.firstname }} {{ entry.lastname?.charAt(0) }}.
                  @if (entry.isCurrentUser) {
                    <span class="you-badge">Vous</span>
                  }
                </span>
                <span class="entry-level">Niveau {{ entry.level }}</span>
              </div>

              <!-- XP -->
              <div class="entry-xp">
                <span class="xp-value">{{ formatXp(entry.xp) }}</span>
                <span class="xp-label">XP</span>
              </div>
            </div>
          }
        </div>

        <!-- Current User Position (if not in top) -->
        @if (currentUserEntry() && !isCurrentUserInList()) {
          <div class="current-user-position">
            <span class="separator">• • •</span>
            <div class="leaderboard-entry current-user highlight">
              <div class="entry-rank">
                <span>{{ currentUserEntry()!.rank }}</span>
              </div>
              <div class="entry-avatar">
                @if (currentUserEntry()!.avatarUrl) {
                  <img [src]="currentUserEntry()!.avatarUrl" alt="Vous" />
                } @else {
                  <div class="avatar-placeholder">
                    {{ getInitials(currentUserEntry()!) }}
                  </div>
                }
              </div>
              <div class="entry-info">
                <span class="entry-name">
                  {{ currentUserEntry()!.firstname }}
                  <span class="you-badge">Vous</span>
                </span>
                <span class="entry-level">Niveau {{ currentUserEntry()!.level }}</span>
              </div>
              <div class="entry-xp">
                <span class="xp-value">{{ formatXp(currentUserEntry()!.xp) }}</span>
                <span class="xp-label">XP</span>
              </div>
            </div>
          </div>
        }
      }

      <!-- Empty State -->
      @else {
        <div class="empty-state">
          <mat-icon>leaderboard</mat-icon>
          <p>Classement bientôt disponible</p>
        </div>
      }
    </section>
  `,
  styles: [`
    .leaderboard-section {
      background: white;
      border-radius: var(--radius-xl, 1rem);
      padding: 1rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    }

    // Header
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }

    .section-title {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 1rem;
      font-weight: 600;
      color: var(--text-primary, #1f2937);
      margin: 0;

      mat-icon {
        font-size: 1.25rem;
        width: 1.25rem;
        height: 1.25rem;
        color: var(--warning, #f59e0b);
      }
    }

    .view-all {
      display: flex;
      align-items: center;
      font-size: 0.875rem;
      color: var(--primary-500, #f97316);
      text-decoration: none;
      font-weight: 500;

      mat-icon {
        font-size: 1.125rem;
        width: 1.125rem;
        height: 1.125rem;
      }
    }

    // Loading
    .loading-state {
      display: flex;
      justify-content: center;
      padding: 2rem;
    }

    // List
    .leaderboard-list {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    // Entry
    .leaderboard-entry {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.625rem 0.75rem;
      background: var(--bg-gray-50, #f9fafb);
      border-radius: var(--radius-lg, 0.75rem);
      transition: background 0.2s;

      &.top-3 {
        background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
      }

      &.rank-1 {
        background: linear-gradient(135deg, #fef3c7 0%, #fcd34d 100%);
      }

      &.rank-2 {
        background: linear-gradient(135deg, #f3f4f6 0%, #d1d5db 100%);
      }

      &.rank-3 {
        background: linear-gradient(135deg, #fed7aa 0%, #fdba74 100%);
      }

      &.current-user {
        border: 2px solid var(--primary-500, #f97316);
      }

      &.highlight {
        background: var(--primary-50, #fff7ed);
      }
    }

    // Rank
    .entry-rank {
      width: 28px;
      text-align: center;
      flex-shrink: 0;

      span {
        font-size: 0.875rem;
        font-weight: 600;
        color: var(--text-secondary, #6b7280);
      }

      .trophy {
        font-size: 1.25rem;
        width: 1.25rem;
        height: 1.25rem;
      }

      .rank-1 & .trophy {
        color: #f59e0b;
      }

      .rank-2 & .trophy {
        color: #9ca3af;
      }

      .rank-3 & .trophy {
        color: #d97706;
      }
    }

    // Avatar
    .entry-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      overflow: hidden;
      flex-shrink: 0;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .avatar-placeholder {
        width: 100%;
        height: 100%;
        background: var(--primary-100, #ffedd5);
        color: var(--primary-600, #ea580c);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 0.75rem;
        font-weight: 600;
        text-transform: uppercase;
      }
    }

    // Info
    .entry-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }

    .entry-name {
      font-size: 0.875rem;
      font-weight: 600;
      color: var(--text-primary, #1f2937);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      display: flex;
      align-items: center;
      gap: 0.375rem;
    }

    .you-badge {
      font-size: 0.625rem;
      font-weight: 600;
      padding: 0.125rem 0.375rem;
      background: var(--primary-500, #f97316);
      color: white;
      border-radius: var(--radius-sm, 0.375rem);
      text-transform: uppercase;
    }

    .entry-level {
      font-size: 0.75rem;
      color: var(--text-secondary, #6b7280);
    }

    // XP
    .entry-xp {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      flex-shrink: 0;
    }

    .xp-value {
      font-size: 0.875rem;
      font-weight: 700;
      color: var(--text-primary, #1f2937);
    }

    .xp-label {
      font-size: 0.625rem;
      color: var(--text-light, #9ca3af);
      text-transform: uppercase;
    }

    // Current User Position
    .current-user-position {
      margin-top: 0.75rem;
      padding-top: 0.75rem;
      border-top: 1px dashed var(--border-light, #e5e7eb);

      .separator {
        display: block;
        text-align: center;
        color: var(--text-light, #9ca3af);
        font-size: 0.75rem;
        margin-bottom: 0.5rem;
      }
    }

    // Empty State
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 2rem 1rem;
      text-align: center;

      mat-icon {
        font-size: 2.5rem;
        width: 2.5rem;
        height: 2.5rem;
        color: var(--text-light, #9ca3af);
        margin-bottom: 0.75rem;
      }

      p {
        font-size: 0.875rem;
        color: var(--text-secondary, #6b7280);
        margin: 0;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaderboardSectionComponent implements OnInit {
  @Input() limit = 10;
  @Input() title = 'Classement';
  @Input() showViewAll = true;

  private http = inject(HttpClient);
  private tenantService = inject(TenantService);
  private authService = inject(AuthService);

  entries = signal<LeaderboardEntry[]>([]);
  currentUserEntry = signal<LeaderboardEntry | null>(null);
  isLoading = signal(true);

  private readonly currentUserId = computed(() => this.authService.currentUser?.id);

  readonly isCurrentUserInList = computed(() => {
    const userId = this.currentUserId();
    return this.entries().some(e => e.userId === userId);
  });

  ngOnInit(): void {
    this.loadLeaderboard();
  }

  private loadLeaderboard(): void {
    // Vérifier si le leaderboard est activé dans les settings
    if (!this.tenantService.isLeaderboardEnabled()) {
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);

    // Appeler l'API du leaderboard tenant
    this.http.get<{ success: boolean; data: { leaderboard: LeaderboardEntry[]; currentUser?: LeaderboardEntry } }>(
      `${environment.apiUrl}/tenant/leaderboard`,
      { params: { limit: this.limit.toString() } }
    ).subscribe({
      next: (response) => {
        if (response.success) {
          const userId = this.currentUserId();

          // Marquer l'utilisateur courant dans la liste
          const entries = response.data.leaderboard.map(entry => ({
            ...entry,
            isCurrentUser: entry.userId === userId,
          }));

          this.entries.set(entries);

          // Position de l'utilisateur s'il n'est pas dans le top
          if (response.data.currentUser) {
            this.currentUserEntry.set({
              ...response.data.currentUser,
              isCurrentUser: true,
            });
          }
        }
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Error loading leaderboard:', err);
        this.isLoading.set(false);
      },
    });
  }

  getTrophyIcon(rank: number): string {
    switch (rank) {
      case 1: return 'emoji_events';
      case 2: return 'workspace_premium';
      case 3: return 'military_tech';
      default: return 'emoji_events';
    }
  }

  getInitials(entry: LeaderboardEntry): string {
    const first = entry.firstname?.charAt(0) || '';
    const last = entry.lastname?.charAt(0) || '';
    return (first + last).toUpperCase() || '?';
  }

  formatXp(xp: number): string {
    if (xp >= 10000) {
      return (xp / 1000).toFixed(1) + 'K';
    }
    return new Intl.NumberFormat('fr-FR').format(xp);
  }
}
