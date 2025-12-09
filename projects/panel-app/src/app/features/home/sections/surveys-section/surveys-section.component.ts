// ================================================================
// SURVEYS SECTION COMPONENT - RÉUTILISE SurveyCardComponent
// projects/panel-app/src/app/features/home/sections/surveys-section/surveys-section.component.ts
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
import { PanelSurveysService, PanelSurveyListItem } from '@panel/features/surveys/panel-surveys.service';
import { TenantService } from '@services/tenant/tenant.service';
import {SurveyCardComponent} from '@shared/components/survey-card/survey-card.component';

@Component({
  selector: 'app-surveys-section',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    SurveyCardComponent, // ✅ Composant existant
  ],
  template: `
    <section class="surveys-section">
      <!-- Header -->
      <div class="section-header">
        <h3 class="section-title">{{ title }}</h3>
        @if (showViewAll && surveys().length > 0) {
          <a routerLink="/surveys" class="view-all">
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

      <!-- Surveys List -->
      @else if (surveys().length > 0) {
        <div class="surveys-list" [class.featured-mode]="featured">
          @for (survey of surveys(); track survey.id) {
            <app-survey-card
              [survey]="survey"
              [mode]="featured ? 'featured' : 'list'"
              [compact]="!featured"
              [showSocialActions]="showSocialActions"
              (onStart)="onStartSurvey($event)"
              (onContinue)="onContinueSurvey($event)"
              (onViewResults)="onViewResults($event)"
            />
          }
        </div>
      }

      <!-- Empty State -->
      @else {
        <div class="empty-state">
          <mat-icon>assignment_turned_in</mat-icon>
          <p>{{ emptyMessage }}</p>
        </div>
      }
    </section>
  `,
  styles: [`
    .surveys-section {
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

    .surveys-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;

      &.featured-mode {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
        gap: 1rem;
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
export class SurveysSectionComponent implements OnInit {
  @Input() limit = 5;
  @Input() featured = false;
  @Input() showViewAll = true;
  @Input() showSocialActions = true;
  @Input() title = 'Sondages disponibles';
  @Input() emptyMessage = 'Aucun sondage disponible pour le moment';

  private surveysService = inject(PanelSurveysService);
  private tenantService = inject(TenantService);
  private router = inject(Router);

  surveys = signal<PanelSurveyListItem[]>([]);
  isLoading = signal(true);

  ngOnInit(): void {
    this.loadSurveys();
  }

  private loadSurveys(): void {
    // Vérifier si le module surveys est activé
    if (!this.tenantService.isModuleEnabled('survey')) {
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);

    // ✅ Utiliser la méthode list() du PanelSurveysService
    this.surveysService.list({
      page: 1,
      limit: this.limit,
      status: 'available', // Sondages disponibles
      sort: this.featured ? 'popular' : 'published_at',
      order: 'desc',
    }).subscribe({
      next: (response) => {
        this.surveys.set(response.data || []);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Error loading surveys:', err);
        this.isLoading.set(false);
      },
    });
  }

  onStartSurvey(survey: PanelSurveyListItem): void {
    this.router.navigate(['/surveys', survey.id, 'take']);
  }

  onContinueSurvey(survey: PanelSurveyListItem): void {
    this.router.navigate(['/surveys', survey.id, 'take']);
  }

  onViewResults(survey: PanelSurveyListItem): void {
    this.router.navigate(['/surveys', survey.id, 'results']);
  }
}
