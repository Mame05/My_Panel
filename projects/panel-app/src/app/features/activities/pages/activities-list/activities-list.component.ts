// src/app/features/activities/pages/activities-list/activities-list.component.ts
// ================================================================
// PAGE LISTE DES ACTIVITÉS
// ✅ CORRIGÉ: Couleurs tenant-aware
// ================================================================

import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatMenuModule } from '@angular/material/menu';
import { MatTabsModule } from '@angular/material/tabs';

import { ActivityService } from '@services/activities/activity.service';
import { ActivityCardComponent } from '@shared/components/activities/activity-card/activity-card.component';
import { Activity, ActivityQueryParams, ActivityType } from '@services/activities/models/activity.models';


@Component({
  selector: 'app-activities-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatMenuModule,
    MatTabsModule,
    ActivityCardComponent,
  ],
  template: `
    <div class="activities-page">
      <!-- Header -->
      <header class="page-header">
        <h1>Activités</h1>
        <p>Quiz, votes et débats pour gagner des récompenses</p>
      </header>

      <!-- Featured Section -->
      <section class="featured-section" *ngIf="activityService.featuredActivities().length > 0">
        <h2>
          <mat-icon>star</mat-icon>
          Populaires
        </h2>
        <div class="featured-scroll">
          @for (activity of activityService.featuredActivities(); track activity.id) {
            <app-activity-card
              [activity]="activity"
              [isCompleted]="isActivityCompleted(activity.id)"
              (cardClick)="openActivity($event)"
              class="featured-card">
            </app-activity-card>
          }
        </div>
      </section>

      <!-- Filters -->
      <section class="filters-section">
        <!-- Search -->
        <mat-form-field appearance="outline" class="search-field">
          <mat-icon matPrefix>search</mat-icon>
          <input matInput
                 placeholder="Rechercher..."
                 [(ngModel)]="searchQuery"
                 (input)="onSearch()">
          <button mat-icon-button matSuffix *ngIf="searchQuery()" (click)="clearSearch()">
            <mat-icon>close</mat-icon>
          </button>
        </mat-form-field>

        <!-- Type Tabs -->
        <mat-tab-group
          class="type-tabs"
          [(selectedIndex)]="selectedTabIndex"
          (selectedIndexChange)="onTypeChange($event)">
          <mat-tab label="Tous"></mat-tab>
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon>quiz</mat-icon>
              <span>Quiz</span>
            </ng-template>
          </mat-tab>
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon>how_to_vote</mat-icon>
              <span>Votes</span>
            </ng-template>
          </mat-tab>
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon>forum</mat-icon>
              <span>Débats</span>
            </ng-template>
          </mat-tab>
        </mat-tab-group>

        <!-- Sort Menu -->
        <button mat-button [matMenuTriggerFor]="sortMenu" class="sort-btn">
          <mat-icon>sort</mat-icon>
          {{ getSortLabel() }}
        </button>
        <mat-menu #sortMenu="matMenu">
          <button mat-menu-item (click)="onSortChange('created_at', 'desc')">
            <mat-icon>schedule</mat-icon>
            Plus récents
          </button>
          <button mat-menu-item (click)="onSortChange('created_at', 'asc')">
            <mat-icon>history</mat-icon>
            Plus anciens
          </button>
          <button mat-menu-item (click)="onSortChange('points_reward', 'desc')">
            <mat-icon>monetization_on</mat-icon>
            Plus de points
          </button>
          <button mat-menu-item (click)="onSortChange('current_participants', 'desc')">
            <mat-icon>trending_up</mat-icon>
            Plus populaires
          </button>
        </mat-menu>
      </section>

      <!-- Activities Grid -->
      <section class="activities-grid">
        @if (activityService.loading() && activityService.activities().length === 0) {
          <div class="loading-state">
            <mat-spinner diameter="48"></mat-spinner>
            <p>Chargement des activités...</p>
          </div>
        } @else if (filteredActivities().length === 0) {
          <div class="empty-state">
            <mat-icon>extension_off</mat-icon>
            <h3>Aucune activité trouvée</h3>
            <p *ngIf="hasActiveFilters()">Essayez de modifier vos filtres</p>
            <button mat-flat-button color="primary" *ngIf="hasActiveFilters()" (click)="resetFilters()">
              <mat-icon>refresh</mat-icon>
              Réinitialiser
            </button>
          </div>
        } @else {
          <div class="grid">
            @for (activity of filteredActivities(); track activity.id) {
              <app-activity-card
                [activity]="activity"
                [isCompleted]="isActivityCompleted(activity.id)"
                (cardClick)="openActivity($event)">
              </app-activity-card>
            }
          </div>

          <!-- Load More -->
          <div class="load-more" *ngIf="activityService.hasMore()">
            <button mat-stroked-button
                    color="primary"
                    (click)="loadMore()"
                    [disabled]="activityService.loading()">
              @if (activityService.loading()) {
                <mat-spinner diameter="20"></mat-spinner>
              } @else {
                <mat-icon>expand_more</mat-icon>
                Voir plus
              }
            </button>
          </div>
        }
      </section>
    </div>
  `,
  styles: [`
    .activities-page {
      padding: 0;
      padding-bottom: 80px;
      max-width: 1200px;
      margin: 0 auto;
      background: var(--bg-gray-50, #f9fafb);
      min-height: 100vh;
    }

    /* ✅ CORRIGÉ: Header avec gradient tenant-aware */
    .page-header {
      background: linear-gradient(135deg, var(--primary-color, #f97316) 0%, var(--primary-dark, #ea580c) 100%);
      color: white;
      padding: 24px 16px;
      text-align: center;
      margin-bottom: 0;

      h1 {
        margin: 0 0 4px;
        font-size: 28px;
        font-weight: 700;
        color: white;
      }

      p {
        margin: 0;
        font-size: 14px;
        color: rgba(255, 255, 255, 0.9);
      }
    }

    /* Featured Section */
    .featured-section {
      padding: 16px;
      margin-bottom: 0;

      h2 {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0 0 16px;
        font-size: 18px;
        font-weight: 600;
        color: var(--text-primary, #1a1a1a);

        mat-icon {
          /* ✅ CORRIGÉ: Couleur tenant */
          color: var(--primary-color, #ffc107);
        }
      }

      .featured-scroll {
        display: flex;
        gap: 16px;
        overflow-x: auto;
        scroll-snap-type: x mandatory;
        padding-bottom: 8px;

        &::-webkit-scrollbar {
          height: 4px;
        }

        /* ✅ CORRIGÉ: Scrollbar tenant-aware */
        &::-webkit-scrollbar-thumb {
          background: var(--primary-color, #ddd);
          border-radius: 2px;
        }

        .featured-card {
          flex: 0 0 280px;
          scroll-snap-align: start;
        }
      }
    }

    /* Filters */
    .filters-section {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 16px;
      background: white;
      margin-bottom: 16px;

      .search-field {
        width: 100%;

        ::ng-deep .mat-mdc-form-field-subscript-wrapper {
          display: none;
        }
      }

      /* ✅ CORRIGÉ: Tabs tenant-aware */
      .type-tabs {
        ::ng-deep {
          .mat-mdc-tab-labels {
            gap: 8px;
          }

          .mat-mdc-tab {
            min-width: auto;
            padding: 0 16px;

            .mdc-tab__content {
              gap: 4px;
            }

            mat-icon {
              font-size: 18px;
              width: 18px;
              height: 18px;
            }
          }

          /* Indicateur actif tenant-aware */
          .mdc-tab-indicator__content--underline {
            border-color: var(--primary-color, #f97316) !important;
          }

          .mdc-tab--active .mdc-tab__text-label {
            color: var(--primary-color, #f97316) !important;
          }
        }
      }

      .sort-btn {
        align-self: flex-start;
        color: var(--text-secondary, #666);

        &:hover {
          color: var(--primary-color, #f97316);
        }
      }
    }

    @media (min-width: 600px) {
      .filters-section {
        flex-direction: row;
        align-items: center;
        flex-wrap: wrap;

        .search-field {
          width: 300px;
        }

        .type-tabs {
          flex: 1;
        }

        .sort-btn {
          margin-left: auto;
        }
      }
    }

    /* Grid */
    .activities-grid {
      padding: 0 16px;

      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
        gap: 16px;
      }

      .loading-state, .empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 48px 24px;
        text-align: center;
        color: var(--text-secondary, #666);

        mat-icon {
          font-size: 64px;
          width: 64px;
          height: 64px;
          margin-bottom: 16px;
          opacity: 0.5;
        }

        h3 {
          margin: 0 0 8px;
          font-size: 18px;
          color: var(--text-primary, #1a1a1a);
        }

        p {
          margin: 0 0 16px;
        }

        /* ✅ CORRIGÉ: Bouton reset tenant-aware */
        button {
          background-color: var(--primary-color, #f97316) !important;
          color: white !important;
        }
      }

      .load-more {
        display: flex;
        justify-content: center;
        margin-top: 24px;

        button {
          min-width: 150px;
          /* ✅ CORRIGÉ: Bouton stroked tenant-aware */
          border-color: var(--primary-color, #f97316) !important;
          color: var(--primary-color, #f97316) !important;

          &:hover {
            background-color: var(--primary-lighter, rgba(249, 115, 22, 0.08)) !important;
          }

          mat-spinner {
            margin-right: 8px;
          }
        }
      }
    }

    @media (min-width: 768px) {
      .activities-page {
        padding: 0;
      }

      .page-header {
        padding: 32px 24px;

        h1 {
          font-size: 32px;
        }
      }

      .featured-section,
      .filters-section,
      .activities-grid {
        padding-left: 24px;
        padding-right: 24px;
      }
    }

    /* ✅ CORRIGÉ: Responsive pour mobile */
    @media (max-width: 599px) {
      .grid {
        grid-template-columns: 1fr !important;
      }

      .featured-card {
        flex: 0 0 85vw !important;
      }
    }
  `],
})
export class ActivitiesListComponent implements OnInit {
  private router = inject(Router);
  activityService = inject(ActivityService);

  // Local state
  searchQuery = signal('');
  selectedTabIndex = 0;
  sortBy = signal('created_at');
  sortOrder = signal<'asc' | 'desc'>('desc');
  completedActivityIds = signal<Set<number>>(new Set());

  // Debounce timer
  private searchTimer: any;

  // Computed: filtered activities
  filteredActivities = computed(() => {
    let activities = this.activityService.activities();

    // Filtre par recherche locale (en plus du backend)
    const query = this.searchQuery().toLowerCase();
    if (query) {
      activities = activities.filter(a =>
        a.title.toLowerCase().includes(query) ||
        a.description?.toLowerCase().includes(query)
      );
    }

    return activities;
  });

  ngOnInit(): void {
    this.loadActivities();
    this.loadFeatured();
    this.loadCompletedIds();
  }

  loadActivities(): void {
    const params: ActivityQueryParams = {
      page: 1,
      limit: 12,
      sortBy: this.sortBy(),
      sortOrder: this.sortOrder(),
      activeOnly: true,
    };

    // Ajouter le type si sélectionné
    const type = this.getSelectedType();
    if (type) {
      params.type = type;
    }

    // Ajouter la recherche
    if (this.searchQuery()) {
      params.search = this.searchQuery();
    }

    this.activityService.getActivities(params).subscribe();
  }

  loadFeatured(): void {
    this.activityService.getFeaturedActivities(5).subscribe();
  }

  loadCompletedIds(): void {
    // TODO: Charger depuis le backend ou le localStorage
    // Pour l'instant, simuler avec un Set vide
  }

  getSelectedType(): ActivityType | null {
    switch (this.selectedTabIndex) {
      case 1: return ActivityType.QUIZ;
      case 2: return ActivityType.VOTE;
      case 3: return ActivityType.DEBATE;
      default: return null;
    }
  }

  onSearch(): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.loadActivities();
    }, 300);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.loadActivities();
  }

  onTypeChange(index: number): void {
    this.selectedTabIndex = index;
    this.loadActivities();
  }

  onSortChange(sortBy: string, sortOrder: 'asc' | 'desc'): void {
    this.sortBy.set(sortBy);
    this.sortOrder.set(sortOrder);
    this.loadActivities();
  }

  getSortLabel(): string {
    const labels: Record<string, string> = {
      'created_at-desc': 'Plus récents',
      'created_at-asc': 'Plus anciens',
      'points_reward-desc': 'Plus de points',
      'current_participants-desc': 'Plus populaires',
    };
    return labels[`${this.sortBy()}-${this.sortOrder()}`] || 'Trier';
  }

  loadMore(): void {
    const params: ActivityQueryParams = {
      sortBy: this.sortBy(),
      sortOrder: this.sortOrder(),
      activeOnly: true,
    };

    const type = this.getSelectedType();
    if (type) params.type = type;
    if (this.searchQuery()) params.search = this.searchQuery();

    this.activityService.loadMore(params);
  }

  hasActiveFilters(): boolean {
    return !!this.searchQuery() || this.selectedTabIndex > 0;
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedTabIndex = 0;
    this.sortBy.set('created_at');
    this.sortOrder.set('desc');
    this.loadActivities();
  }

  isActivityCompleted(activityId: number): boolean {
    return this.completedActivityIds().has(activityId);
  }

  openActivity(activity: Activity): void {
    // Sauvegarder l'activité dans le service pour éviter un reload
    this.activityService.setCurrentActivity(activity);

    // Router vers le player approprié
    switch (activity.type) {
      case ActivityType.QUIZ:
        this.router.navigate(['/activities', activity.id, 'quiz']);
        break;
      case ActivityType.VOTE:
        this.router.navigate(['/activities', activity.id, 'vote']);
        break;
      case ActivityType.DEBATE:
        this.router.navigate(['/activities', activity.id, 'debate']);
        break;
      default:
        this.router.navigate(['/activities', activity.id]);
    }
  }
}
