// ================================================================
// QUICK ACTIONS SECTION COMPONENT
// projects/panel-app/src/app/features/home/sections/quick-actions-section/quick-actions-section.component.ts
// ================================================================

import {
  Component,
  Input,
  inject,
  computed,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatRippleModule } from '@angular/material/core';

import {ActivityService} from '@services/activities/activity.service';
import {TenantService} from '@services/tenant';

interface QuickAction {
  key: string;
  label: string;
  icon: string;
  route: string;
  color?: string;
  badge?: number;
  dependsOnModule?: string;
}

@Component({
  selector: 'app-quick-actions-section',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, MatRippleModule],
  template: `
    <section class="quick-actions-section">
      <div class="actions-grid" [class]="'style-' + style">
        @for (action of filteredActions(); track action.key) {
          <div
            class="action-item"
            [routerLink]="action.route"
            [style.--action-color]="action.color || primaryColor()"
            matRipple
          >
            <div class="action-icon">
              <mat-icon>{{ action.icon }}</mat-icon>
              @if (action.badge && action.badge > 0) {
                <span class="action-badge">{{ action.badge }}</span>
              }
            </div>
            <span class="action-label">{{ action.label }}</span>
          </div>
        }
      </div>
    </section>
  `,
  styles: [`
    .quick-actions-section {
      // Container
    }

    // Grid Styles
    .actions-grid {
      display: grid;
      gap: 0.75rem;

      // Cards style (default)
      &.style-cards {
        grid-template-columns: repeat(4, 1fr);

        @media (max-width: 400px) {
          grid-template-columns: repeat(3, 1fr);
        }

        .action-item {
          flex-direction: column;
          background: white;
          border-radius: var(--radius-lg, 0.75rem);
          padding: 1rem 0.5rem;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
        }

        .action-icon {
          width: 48px;
          height: 48px;
          margin-bottom: 0.5rem;

          mat-icon {
            font-size: 1.5rem;
            width: 1.5rem;
            height: 1.5rem;
          }
        }

        .action-label {
          font-size: 0.75rem;
          text-align: center;
        }
      }

      // Pills style
      &.style-pills {
        grid-template-columns: repeat(2, 1fr);

        .action-item {
          flex-direction: row;
          background: white;
          border-radius: var(--radius-xl, 1rem);
          padding: 0.75rem 1rem;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
        }

        .action-icon {
          width: 40px;
          height: 40px;
          margin-right: 0.75rem;
        }

        .action-label {
          font-size: 0.875rem;
        }
      }

      // Compact style
      &.style-compact {
        grid-template-columns: repeat(4, 1fr);
        gap: 0.5rem;

        .action-item {
          flex-direction: column;
          background: transparent;
          padding: 0.75rem 0.25rem;
        }

        .action-icon {
          width: 44px;
          height: 44px;
          margin-bottom: 0.375rem;
          background: color-mix(in srgb, var(--action-color) 15%, transparent);
        }

        .action-label {
          font-size: 0.6875rem;
          text-align: center;
        }
      }
    }

    // Action Item
    .action-item {
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s;

      &:hover {
        transform: translateY(-2px);
      }

      &:active {
        transform: scale(0.98);
      }
    }

    // Icon
    .action-icon {
      position: relative;
      border-radius: var(--radius-lg, 0.75rem);
      background: color-mix(in srgb, var(--action-color, #f97316) 12%, transparent);
      display: flex;
      align-items: center;
      justify-content: center;

      mat-icon {
        color: var(--action-color, #f97316);
      }
    }

    // Badge
    .action-badge {
      position: absolute;
      top: -4px;
      right: -4px;
      min-width: 18px;
      height: 18px;
      padding: 0 4px;
      background: var(--error, #ef4444);
      color: white;
      font-size: 0.625rem;
      font-weight: 700;
      border-radius: 9px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    // Label
    .action-label {
      font-weight: 500;
      color: var(--text-primary, #1f2937);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuickActionsSectionComponent {
  @Input() style: 'cards' | 'pills' | 'compact' = 'cards';
  @Input() items: QuickAction[] = [];

  private tenantService = inject(TenantService);
  private router = inject(Router);

  readonly primaryColor = computed(() => this.tenantService.primaryColor());

  // Actions par défaut si aucune config
  private readonly defaultActions: QuickAction[] = [
    {
      key: 'surveys',
      label: 'Sondages',
      icon: 'poll',
      route: '/surveys',
      color: '#3b82f6',
      dependsOnModule: 'survey',
    },
    {
      key: 'activities',
      label: 'Activités',
      icon: 'sports_esports',
      route: '/activities',
      color: '#8b5cf6',
      dependsOnModule: 'activity',
    },
    {
      key: 'payments',
      label: 'Gains',
      icon: 'account_balance_wallet',
      route: '/payments',
      color: '#10b981',
      dependsOnModule: 'payments',
    },
    {
      key: 'profile',
      label: 'Profil',
      icon: 'person',
      route: '/profile',
      color: '#f59e0b',
    },
  ];

  readonly filteredActions = computed(() => {
    const actions = this.items.length > 0 ? this.items : this.defaultActions;

    return actions.filter(action => {
      // Filtrer par module si spécifié
      if (action.dependsOnModule) {
        return this.tenantService.isModuleEnabled(action.dependsOnModule);
      }
      return true;
    });
  });
}
