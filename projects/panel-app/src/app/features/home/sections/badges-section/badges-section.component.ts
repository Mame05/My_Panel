// ================================================================
// BADGES SECTION COMPONENT - RÉUTILISE BadgeCardComponent
// projects/panel-app/src/app/features/home/sections/badges-section/badges-section.component.ts
// ================================================================

import {
  Component,
  Input,
  OnInit,
  inject,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

// ✅ Réutiliser les composants existants
import { PanelRewardsService, Badge, UserBadge } from '@panel/features/rewards/services/panel-rewards.service';
import { TenantService } from '@services/tenant/tenant.service';
import {BadgeCardComponent, BadgeWithProgress} from 'shared-ui';

@Component({
  selector: 'app-badges-section',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatIconModule,
    MatProgressSpinnerModule,
    BadgeCardComponent, // ✅ Composant existant
  ],
  template: `
    <section class="badges-section">
      <!-- Header -->
      <div class="section-header">
        <h3 class="section-title">
          <mat-icon>military_tech</mat-icon>
          {{ title }}
        </h3>
        @if (showViewAll) {
          <a routerLink="/rewards/badges" class="view-all">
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

      <!-- Recent Badges -->
      @else if (recentBadges().length > 0) {
        <div class="badges-grid">
          @for (badgeData of recentBadges(); track badgeData.badge.id) {
            <app-badge-card
              [badge]="badgeData.badge"
              [userBadge]="badgeData.userBadge"
              [progress]="badgeData.progress"
              [size]="'small'"
              [compact]="true"
              (badgeClick)="onBadgeClick($event)"
            />
          }
        </div>
      }

      <!-- Empty State -->
      @else {
        <div class="empty-state">
          <mat-icon>emoji_events</mat-icon>
          <p>{{ emptyMessage }}</p>
          <a routerLink="/rewards/badges" class="discover-link">
            Découvrir les badges
            <mat-icon>arrow_forward</mat-icon>
          </a>
        </div>
      }

      <!-- Progress Summary -->
      @if (!isLoading() && totalBadges() > 0) {
        <div class="progress-summary">
          <div class="progress-bar">
            <div
              class="progress-fill"
              [style.width.%]="completionRate()"
            ></div>
          </div>
          <span class="progress-text">
            {{ unlockedCount() }}/{{ totalBadges() }} badges débloqués
          </span>
        </div>
      }
    </section>
  `,
  styles: [`
    .badges-section {
      background: white;
      border-radius: var(--radius-xl, 1rem);
      padding: 1rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    }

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

      &:hover {
        text-decoration: underline;
      }
    }

    .loading-state {
      display: flex;
      justify-content: center;
      padding: 2rem;
    }

    .badges-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;

      /* Chaque badge prend une largeur min pour afficher le texte */
      app-badge-card {
        flex: 0 0 auto;
        min-width: 120px;
        max-width: 150px;
      }
    }

    /* Alternative grid pour desktop */
    @media (min-width: 640px) {
      .badges-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
        gap: 1rem;

        app-badge-card {
          min-width: unset;
          max-width: unset;
        }
      }
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 1.5rem 1rem;
      text-align: center;

      mat-icon {
        font-size: 2.5rem;
        width: 2.5rem;
        height: 2.5rem;
        color: var(--text-light, #9ca3af);
        margin-bottom: 0.5rem;
      }

      p {
        font-size: 0.875rem;
        color: var(--text-secondary, #6b7280);
        margin: 0 0 0.75rem;
      }

      .discover-link {
        display: flex;
        align-items: center;
        gap: 0.25rem;
        font-size: 0.875rem;
        color: var(--primary-500, #f97316);
        text-decoration: none;
        font-weight: 500;

        mat-icon {
          font-size: 1rem;
          width: 1rem;
          height: 1rem;
          color: inherit;
        }

        &:hover {
          text-decoration: underline;
        }
      }
    }

    .progress-summary {
      margin-top: 1rem;
      padding-top: 1rem;
      border-top: 1px solid var(--border-light, #e5e7eb);
    }

    .progress-bar {
      height: 6px;
      background: var(--bg-gray-200, #e5e7eb);
      border-radius: 3px;
      overflow: hidden;
      margin-bottom: 0.5rem;
    }

    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, var(--warning, #f59e0b), var(--primary-500, #f97316));
      border-radius: 3px;
      transition: width 0.5s ease-out;
    }

    .progress-text {
      font-size: 0.75rem;
      color: var(--text-secondary, #6b7280);
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgesSectionComponent implements OnInit {
  @Input() limit = 6;
  @Input() showViewAll = true;
  @Input() showProgress = true;
  @Input() title = 'Mes Badges';
  @Input() emptyMessage = 'Gagnez des badges en participant !';

  private rewardsService = inject(PanelRewardsService);
  private tenantService = inject(TenantService);
  private router = inject(Router);

  recentBadges = signal<BadgeWithProgress[]>([]);
  totalBadges = signal(0);
  unlockedCount = signal(0);
  isLoading = signal(true);

  completionRate = signal(0);

  ngOnInit(): void {
    this.loadBadges();
  }

  private loadBadges(): void {
    // Vérifier si le module badges est activé
    if (!this.tenantService.isModuleEnabled('badges') && !this.tenantService.isModuleEnabled('rewards')) {
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);

    // ✅ Utiliser getMyBadges() du PanelRewardsService
    this.rewardsService.getMyBadges().subscribe({
      next: (response) => {
        // ✅ Mapper vers BadgeWithProgress
        const earnedBadges: BadgeWithProgress[] = response.earned.map(ub => ({
          badge: this.mapToSharedBadge(ub.badge!),
          userBadge: this.mapToSharedUserBadge(ub),
          progress: 100,
        }));

        const availableBadges: BadgeWithProgress[] = response.available.map(b => ({
          badge: this.mapToSharedBadge(b),
          userBadge: undefined,
          progress: 0, // Pas de progression disponible depuis l'API
        }));

        // Trier earned par date (plus récent en premier) et limiter
        const sortedEarned = earnedBadges
          .sort((a, b) => {
            const dateA = a.userBadge?.earned_at ? new Date(a.userBadge.earned_at).getTime() : 0;
            const dateB = b.userBadge?.earned_at ? new Date(b.userBadge.earned_at).getTime() : 0;
            return dateB - dateA;
          })
          .slice(0, this.limit);

        this.recentBadges.set(sortedEarned);
        this.totalBadges.set(response.stats.totalAvailable);
        this.unlockedCount.set(response.stats.totalEarned);
        this.completionRate.set(response.stats.completionRate);

        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Error loading badges:', err);
        this.isLoading.set(false);
      },
    });
  }

  /**
   * ✅ Mapper Badge du PanelRewardsService vers Badge du shared-models
   */
  private mapToSharedBadge(badge: Badge): any {
    return {
      id: badge.id,
      name: badge.name,
      description: badge.description,
      icon: badge.icon,
      image_url: badge.image_url,
      color: badge.color,
      xp_required: badge.xp_required,
      criteria: badge.criteria,
      rarity: badge.rarity,
      is_active: badge.is_active,
      sort_order: badge.sort_order,
      created_at: badge.created_at,
      updated_at: badge.updated_at,
    };
  }

  /**
   * ✅ Mapper UserBadge du PanelRewardsService vers UserBadge du shared-models
   */
  private mapToSharedUserBadge(userBadge: UserBadge): any {
    return {
      id: userBadge.id,
      user_id: userBadge.user_id,
      badge_id: userBadge.badge_id,
      earned_at: userBadge.earned_at,
      progress_data: userBadge.progress_data,
      is_visible: userBadge.is_visible,
    };
  }

  onBadgeClick(badge: any): void {
    this.router.navigate(['/rewards/badges'], { queryParams: { badge: badge.id } });
  }
}
