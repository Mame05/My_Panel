// ================================================================
// STATS SECTION COMPONENT
// projects/panel-app/src/app/features/home/sections/stats-section/stats-section.component.ts
// ================================================================

import {
  Component,
  inject,
  computed,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatRippleModule } from '@angular/material/core';

import { TenantService } from '@services/tenant/tenant.service';

interface StatCard {
  icon: string;
  label: string;
  value: string | number;
  route?: string;
  color: string;
}

@Component({
  selector: 'app-stats-section',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, MatRippleModule],
  template: `
    <section class="stats-section">
      <div class="stats-grid">
        @for (stat of stats(); track stat.label) {
          <div
            class="stat-card"
            [class.clickable]="stat.route"
            [routerLink]="stat.route || null"
            [style.--stat-color]="stat.color"
            matRipple
            [matRippleDisabled]="!stat.route"
          >
            <div class="stat-icon">
              <mat-icon>{{ stat.icon }}</mat-icon>
            </div>
            <div class="stat-content">
              <span class="stat-value">{{ stat.value }}</span>
              <span class="stat-label">{{ stat.label }}</span>
            </div>
          </div>
        }
      </div>
    </section>
  `,
  styles: [`
    .stats-section {
      // Container
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.75rem;

      @media (min-width: 640px) {
        grid-template-columns: repeat(4, 1fr);
      }
    }

    .stat-card {
      background: white;
      border-radius: var(--radius-lg, 0.75rem);
      padding: 1rem;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
      transition: transform 0.2s, box-shadow 0.2s;

      &.clickable {
        cursor: pointer;

        &:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }
      }
    }

    .stat-icon {
      width: 40px;
      height: 40px;
      border-radius: var(--radius-md, 0.5rem);
      background: color-mix(in srgb, var(--stat-color, #f97316) 15%, transparent);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      mat-icon {
        font-size: 1.25rem;
        width: 1.25rem;
        height: 1.25rem;
        color: var(--stat-color, #f97316);
      }
    }

    .stat-content {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .stat-value {
      font-size: 1.25rem;
      font-weight: 700;
      color: var(--text-primary, #1f2937);
      line-height: 1.2;
    }

    .stat-label {
      font-size: 0.75rem;
      color: var(--text-secondary, #6b7280);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatsSectionComponent {
  private tenantService = inject(TenantService);

  // Computed stats
  readonly surveysCompleted = computed(() => this.tenantService.surveysCompleted());
  readonly activitiesCompleted = computed(() => this.tenantService.activitiesCompleted());
  readonly level = computed(() => this.tenantService.level());
  readonly availablePoints = computed(() => this.tenantService.availablePoints());

  // Modules enabled
  readonly surveysEnabled = computed(() => this.tenantService.isModuleEnabled('survey'));
  readonly activitiesEnabled = computed(() =>
    this.tenantService.isModuleEnabled('activity') ||
    this.tenantService.isModuleEnabled('quiz')
  );
  readonly paymentsEnabled = computed(() => this.tenantService.isModuleEnabled('payments'));

  readonly stats = computed((): StatCard[] => {
    const cards: StatCard[] = [];

    // Points (toujours affiché)
    cards.push({
      icon: 'account_balance_wallet',
      label: 'Points disponibles',
      value: this.formatNumber(this.availablePoints()),
      route: this.paymentsEnabled() ? '/payments' : undefined,
      color: '#10b981',
    });

    // Surveys
    if (this.surveysEnabled()) {
      cards.push({
        icon: 'poll',
        label: 'Sondages complétés',
        value: this.surveysCompleted(),
        route: '/surveys',
        color: '#3b82f6',
      });
    }

    // Activities
    if (this.activitiesEnabled()) {
      cards.push({
        icon: 'emoji_events',
        label: 'Activités',
        value: this.activitiesCompleted(),
        route: '/activities',
        color: '#8b5cf6',
      });
    }

    // Level (toujours affiché)
    cards.push({
      icon: 'military_tech',
      label: 'Niveau',
      value: this.level(),
      route: '/rewards',
      color: '#f59e0b',
    });

    return cards;
  });

  private formatNumber(num: number): string {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return new Intl.NumberFormat('fr-FR').format(num);
  }
}
