// ================================================================
// ACTIVITIES SECTION COMPONENT - RÉUTILISE ActivityCardComponent
// projects/panel-app/src/app/features/home/sections/activities-section/activities-section.component.ts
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
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

// ✅ Réutiliser le composant existant
import { ActivityService } from '@services/activities/activity.service';
import { Activity, ActivityType } from '@services/activities/models/activity.models';
import { TenantService } from '@services/tenant/tenant.service';
import {ActivityCardComponent} from '@shared/components/activities/activity-card/activity-card.component';

@Component({
  selector: 'app-activities-section',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    ActivityCardComponent, // ✅ Composant existant
  ],
  template: `
    <section class="activities-section">
      <!-- Header -->
      <div class="section-header">
        <h3 class="section-title">{{ title }}</h3>
        @if (showViewAll && activities().length > 0) {
          <a [routerLink]="viewAllRoute" [queryParams]="viewAllParams" class="view-all">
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

      <!-- Activities Grid -->
      @else if (activities().length > 0) {
        <div class="activities-grid" [class.single-column]="activities().length === 1">
          @for (activity of activities(); track activity.id) {
            <app-activity-card
              [activity]="activity"
              [isCompleted]="participatedIds().has(activity.id)"
              (cardClick)="onActivityClick($event)"
            />
          }
        </div>
      }

      <!-- Empty State -->
      @else {
        <div class="empty-state">
          <mat-icon>{{ emptyIcon }}</mat-icon>
          <p>{{ emptyMessage }}</p>
        </div>
      }
    </section>
  `,
  styles: [`
    .activities-section {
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
      font-size: 1rem;
      font-weight: 600;
      color: var(--text-primary, #1f2937);
      margin: 0;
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

    .activities-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.75rem;

      &.single-column {
        grid-template-columns: 1fr;
      }

      @media (min-width: 640px) {
        grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));

        &.single-column {
          grid-template-columns: repeat(2, 1fr);
        }
      }
    }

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
export class ActivitiesSectionComponent implements OnInit {
  @Input() limit = 4;
  @Input() type: 'all' | 'quiz' | 'vote' | 'debate' = 'all';
  @Input() showViewAll = true;
  @Input() title = 'Activités';
  @Input() emptyMessage = 'Aucune activité disponible';
  @Input() emptyIcon = 'sports_esports';

  private activityService = inject(ActivityService);
  private tenantService = inject(TenantService);
  private router = inject(Router);

  activities = signal<Activity[]>([]);
  participatedIds = signal<Set<number>>(new Set());
  isLoading = signal(true);

  get viewAllRoute(): string {
    return '/activities';
  }

  get viewAllParams(): { type?: string } {
    return this.type !== 'all' ? { type: this.type } : {};
  }

  ngOnInit(): void {
    this.loadActivities();
  }

  private loadActivities(): void {
    // Vérifier si un des modules d'activité est activé
    const moduleEnabled = this.tenantService.isModuleEnabled('activity') ||
      this.tenantService.isModuleEnabled('quiz') ||
      this.tenantService.isModuleEnabled('vote') ||
      this.tenantService.isModuleEnabled('debate') ||
      this.tenantService.isModuleEnabled('activities');

    if (!moduleEnabled) {
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);

    // ✅ Utiliser les bons paramètres selon ActivityQueryParams
    const params: any = {
      page: 1,
      limit: this.limit,
      activeOnly: true,
    };

    // ✅ Mapper le type string vers ActivityType enum
    if (this.type !== 'all') {
      params.type = this.type.toUpperCase() as ActivityType;
    }

    this.activityService.getActivities(params).subscribe({
      next: (response) => {
        this.activities.set(response.data || []);

        // ✅ Vérifier les participations pour chaque activité individuellement
        this.checkParticipations(response.data || []);

        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Error loading activities:', err);
        this.isLoading.set(false);
      },
    });
  }

  /**
   * ✅ Vérifier les participations via checkParticipation individuel
   */
  private checkParticipations(activities: Activity[]): void {
    const ids = new Set<number>();

    activities.forEach(activity => {
      this.activityService.checkParticipation(activity.id).subscribe({
        next: (response) => {
          if (response.hasParticipated) {
            ids.add(activity.id);
            this.participatedIds.set(new Set(ids));
          }
        },
        error: () => {
          // Ignorer les erreurs silencieusement
        }
      });
    });
  }

  onActivityClick(activity: Activity): void {
    this.router.navigate(['/activities', activity.id]);
  }
}
