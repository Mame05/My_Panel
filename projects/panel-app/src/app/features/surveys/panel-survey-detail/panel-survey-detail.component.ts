// panel-survey-detail.component.ts
import { Component, OnInit, OnDestroy, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

// Material
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDividerModule } from '@angular/material/divider';
import {PanelSurveysService} from '@panel/features/surveys/panel-surveys.service';

// Services


@Component({
  selector: 'panel-survey-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatSnackBarModule,
    MatDividerModule
  ],
  templateUrl: './panel-survey-detail.component.html',
  styleUrls: ['./panel-survey-detail.component.scss']
})
export class PanelSurveyDetailComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private surveysService = inject(PanelSurveysService);
  private snackBar = inject(MatSnackBar);

  survey = signal<any>(null);
  isLoading = signal(true);
  surveyId = signal<number>(0);

  ngOnInit(): void {
    const id = this.route.snapshot.params['id'];
    this.surveyId.set(+id);
    this.loadSurveyDetail();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadSurveyDetail(): void {
    this.isLoading.set(true);

    this.surveysService.getDetail(this.surveyId())
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (survey) => {
          this.survey.set(survey);
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Erreur lors du chargement:', error);
          this.isLoading.set(false);
          this.showNotification('Impossible de charger ce sondage', 'error');
          this.router.navigate(['/panel/surveys']);
        }
      });
  }

  startSurvey(): void {
    const survey = this.survey();

    if (!survey.can_participate) {
      this.showNotification('Vous avez déjà complété ce sondage', 'info');
      return;
    }

    if (survey.slots_remaining === 0) {
      this.showNotification('Ce sondage est complet', 'error');
      return;
    }

    this.router.navigate(['/panel/surveys', this.surveyId(), 'take']);
  }

  goBack(): void {
    this.router.navigate(['/panel/surveys']);
  }

  formatDuration(minutes: number): string {
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h${mins}min` : `${hours}h`;
  }

  getCategoryIcon(category: string): string {
    const icons: { [key: string]: string } = {
      'marketing': 'campaign',
      'satisfaction': 'sentiment_satisfied',
      'produit': 'inventory_2',
      'service': 'support_agent',
      'autre': 'quiz'
    };
    return icons[category] || 'poll';
  }

  private showNotification(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: [`${type}-snackbar`]
    });
  }
}
