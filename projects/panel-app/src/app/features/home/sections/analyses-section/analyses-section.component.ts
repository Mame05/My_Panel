// ================================================================
// ANALYSES SECTION COMPONENT - RÉUTILISE AnalysisCardComponent
// projects/panel-app/src/app/features/home/sections/analyses-section/analyses-section.component.ts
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

// ✅ Réutiliser le composant existant
import {AnalysisCardData, PanelAnalysisService} from '@panel/features/analysis/services/panel-analysis.service';
import { TenantService } from '@services/tenant/tenant.service';
import {AnalysisCardComponent} from '@shared/components/analysis-card/analysis-card.component';

@Component({
  selector: 'app-analyses-section',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatIconModule,
    MatProgressSpinnerModule,
    AnalysisCardComponent, // ✅ Composant existant
  ],
  template: `
    <section class="analyses-section">
      <!-- Header -->
      <div class="section-header">
        <h3 class="section-title">{{ title }}</h3>
        @if (showViewAll && analyses().length > 0) {
          <a routerLink="/analysis" class="view-all">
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

      <!-- Analyses Grid -->
      @else if (analyses().length > 0) {
        <div class="analyses-grid">
          @for (analysis of analyses(); track analysis.id) {
            <app-analysis-card
              [analysis]="analysis"
              [mode]="'grid'"
              [showSocialActions]="true"
              (onRead)="onReadAnalysis($event)"
            />
          }
        </div>
      }

      <!-- Empty State -->
      @else {
        <div class="empty-state">
          <mat-icon>analytics</mat-icon>
          <p>{{ emptyMessage }}</p>
        </div>
      }
    </section>
  `,
  styles: [`
    .analyses-section {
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

    .analyses-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 1rem;

      @media (min-width: 640px) {
        grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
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
export class AnalysesSectionComponent implements OnInit {
  @Input() limit = 3;
  @Input() trending = false;
  @Input() showViewAll = true;
  @Input() title = 'Analyses récentes';
  @Input() emptyMessage = 'Aucune analyse disponible';

  private analysisService = inject(PanelAnalysisService);
  private tenantService = inject(TenantService);
  private router = inject(Router);

  analyses = signal<AnalysisCardData[]>([]);
  isLoading = signal(true);

  ngOnInit(): void {
    this.loadAnalyses();
  }

  private loadAnalyses(): void {
    // Vérifier si le module analysis est activé
    if (!this.tenantService.isModuleEnabled('analysis')) {
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);

    // ✅ Utiliser les bonnes méthodes du PanelAnalysisService
    const request$ = this.trending
      ? this.analysisService.getTrending(this.limit)
      : this.analysisService.getRecent(this.limit);

    request$.subscribe({
      next: (response) => {
        this.analyses.set(response.data || []);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Error loading analyses:', err);
        this.isLoading.set(false);
      },
    });
  }

  onReadAnalysis(analysis: AnalysisCardData): void {
    this.router.navigate(['/analysis', analysis.id]);
  }
}
