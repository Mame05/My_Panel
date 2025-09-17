// ================================================================
// SURVEY DETAIL COMPONENT - AFRIK SURVEY V2 AVEC VRAIES DONNÉES
// ================================================================
// Fichier: projects/admin-app/src/app/features/surveys/survey-detail/survey-detail.component.ts

import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil, forkJoin } from 'rxjs';

// Material Imports
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTabsModule } from '@angular/material/tabs';

// Services & Models
import {
  SurveysService,
  Survey,
  SurveyAnalytics,
  UpdateSurveyDto,
  SurveyComment
} from 'shared-services';
import {SurveyResponsesComponent} from '@admin/features/surveys/survey-responses/survey-responses.component';

@Component({
  selector: 'app-survey-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatIconModule,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatProgressBarModule,
    MatMenuModule,
    MatDividerModule,
    MatBadgeModule,
    MatTooltipModule,
    MatSnackBarModule,
    MatDialogModule,
    MatTableModule,
    MatPaginatorModule,
    MatTabsModule,
    SurveyResponsesComponent
  ],
  templateUrl: './survey-detail.component.html',
  styleUrls: ['./survey-detail.component.scss']
})
export class SurveyDetailComponent implements OnInit, OnDestroy {

  // Services
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private surveysService = inject(SurveysService);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);

  private destroy$ = new Subject<void>();

  // State signals avec vraies données
  surveyId = signal<number | null>(null);
  survey = signal<Survey | null>(null);
  analytics = signal<SurveyAnalytics | null>(null);
  comments = signal<SurveyComment[]>([]);
  isLoading = signal(true);
  isUpdating = signal(false);
  activeTab = signal(0);

  // Computed properties
  participationProgress = computed(() => {
    const survey = this.survey();
    if (!survey || !survey.max_participants) return 0;
    return Math.round((survey.current_participants / survey.max_participants) * 100);
  });

  completionRate = computed(() => {
    const survey = this.survey();
    return survey?.completion_rate ? Math.round(survey.completion_rate * 100) : 0;
  });

  totalLikes = computed(() => {
    const survey = this.survey();
    return survey?._count?.likes || survey?.like_count || 0;
  });

  totalComments = computed(() => {
    const survey = this.survey();
    return survey?._count?.comments || survey?.comment_count || 0;
  });

  totalCost = computed(() => {
    const survey = this.survey();
    if (!survey) return 0;
    return (survey.current_participants || 0) * (survey.points_reward || 0);
  });

  maxPotentialCost = computed(() => {
    const survey = this.survey();
    if (!survey) return 0;
    return (survey.max_participants || 0) * (survey.points_reward || 0);
  });

  budgetUsage = computed(() => {
    const total = this.totalCost();
    const max = this.maxPotentialCost();
    return max > 0 ? Math.round((total / max) * 100) : 0;
  });

  completedParticipants = computed(() => {
    const survey = this.survey();
    const analytics = this.analytics();
    return survey?.completed_participants || analytics?.overview?.total_completed || 0;
  });

  averageDuration = computed(() => {
    const survey = this.survey();
    const analytics = this.analytics();
    if (analytics?.overview?.avg_completion_time) {
      return Math.round(analytics.overview.avg_completion_time);
    }
    if (survey?.avg_duration) {
      return Math.round(survey.avg_duration / 60);
    }
    return survey?.estimated_duration || 0;
  });

  qualityScore = computed(() => {
    const analytics = this.analytics();
    if (analytics?.quality_metrics?.avg_quality_score) {
      return (analytics.quality_metrics.avg_quality_score * 100).toFixed(1);
    }
    return 'N/A';
  });

  ngOnInit() {
    this.loadSurveyData();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadSurveyData() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.router.navigate(['/admin/surveys']);
      return;
    }

    const surveyId = +id;
    this.surveyId.set(surveyId);
    this.isLoading.set(true);

    // Charger toutes les vraies données en parallèle
    forkJoin({
      survey: this.surveysService.getSurveyById(surveyId),
      analytics: this.surveysService.getSurveyAnalytics(surveyId),
      comments: this.surveysService.getComments(surveyId, 1, 5)
    }).pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.survey.set(data.survey);
          this.analytics.set(data.analytics);
          this.comments.set(data.comments.comments || []);
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Erreur lors du chargement:', error);
          // Charger au moins le sondage de base
          this.loadSurveyBasic(surveyId);
        }
      });
  }

  private loadSurveyBasic(surveyId: number) {
    this.surveysService.getSurveyById(surveyId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (survey) => {
          this.survey.set(survey);
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Erreur critique:', error);
          this.snackBar.open('Erreur lors du chargement du sondage', 'Fermer', {
            duration: 3000,
            panelClass: ['error-snackbar']
          });
          this.isLoading.set(false);
          this.router.navigate(['/admin/surveys']);
        }
      });
  }

  refreshData() {
    this.loadSurveyData();
    this.showNotification('Données actualisées', 'success');
  }

  goBack() {
    this.router.navigate(['/admin/surveys']);
  }

  editSurvey() {
    const surveyId = this.surveyId();
    if (surveyId) {
      this.router.navigate(['/admin/surveys', surveyId, 'edit']);
    }
  }

  duplicateSurvey() {
    const surveyId = this.surveyId();
    if (surveyId) {
      this.router.navigate(['/admin/surveys', surveyId, 'duplicate']);
    }
  }

  previewSurvey() {
    const surveyId = this.surveyId();
    if (surveyId) {
      this.router.navigate(['/admin/surveys', surveyId, 'preview']);
    }
  }

  viewAnalytics() {
    const surveyId = this.surveyId();
    if (surveyId) {
      this.router.navigate(['/admin/surveys', surveyId, 'analytics']);
    }
  }

  toggleSurveyStatus() {
    const survey = this.survey();
    if (!survey) return;

    this.isUpdating.set(true);
    const newStatus = survey.status === 'active' ? 'paused' : 'active';

    const updateData: UpdateSurveyDto = {
      status: newStatus as any
    };

    this.surveysService.updateSurvey(survey.id, updateData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updatedSurvey) => {
          this.survey.set(updatedSurvey);
          this.showNotification(
            `Sondage ${newStatus === 'active' ? 'activé' : 'suspendu'} avec succès`,
            'success'
          );
          this.isUpdating.set(false);
        },
        error: (error) => {
          console.error('Erreur lors de la mise à jour:', error);
          this.showNotification('Erreur lors de la mise à jour', 'error');
          this.isUpdating.set(false);
        }
      });
  }

  exportData(format: 'csv' | 'json' | 'xlsx' = 'csv') {
    const surveyId = this.surveyId();
    if (!surveyId) return;

    this.surveysService.exportSurveyData(surveyId, { format })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (blob) => {
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `survey-${surveyId}-${new Date().getTime()}.${format}`;
          link.click();
          window.URL.revokeObjectURL(url);
          this.showNotification(`Export ${format.toUpperCase()} réussi`, 'success');
        },
        error: (error) => {
          console.error('Erreur lors de l\'export:', error);
          this.showNotification('Erreur lors de l\'export', 'error');
        }
      });
  }

  deleteSurvey() {
    const survey = this.survey();
    if (!survey) return;

    if (confirm(`Êtes-vous sûr de vouloir supprimer le sondage "${survey.title}" ?\n\nCette action est irréversible.`)) {
      this.surveysService.deleteSurvey(survey.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.showNotification('Sondage supprimé avec succès', 'success');
            this.router.navigate(['/admin/surveys']);
          },
          error: (error) => {
            console.error('Erreur lors de la suppression:', error);
            this.showNotification('Erreur lors de la suppression', 'error');
          }
        });
    }
  }

  // Méthodes helper
  getStatusLabel(status: string | undefined): string {
    const statusLabels: Record<string, string> = {
      'draft': 'Brouillon',
      'active': 'Actif',
      'paused': 'En pause',
      'completed': 'Terminé',
      'archived': 'Archivé'
    };
    return statusLabels[status || ''] || status || '';
  }

  getStatusIcon(status: string | undefined): string {
    const statusIcons: Record<string, string> = {
      'draft': 'edit',
      'active': 'play_circle',
      'paused': 'pause_circle',
      'completed': 'check_circle',
      'archived': 'archive'
    };
    return statusIcons[status || ''] || 'help';
  }

  getCategoryIcon(category: string | undefined): string {
    const icons: Record<string, string> = {
      'marketing': 'campaign',
      'satisfaction': 'sentiment_satisfied',
      'produit': 'inventory_2',
      'service': 'support_agent',
      'autre': 'quiz'
    };
    return icons[category || ''] || 'poll';
  }

  formatDate(date: string | undefined): string {
    if (!date) return 'Non défini';
    return new Date(date).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XOF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  }

  getExpirationStatus(): 'expired' | 'soon' | 'active' | null {
    const survey = this.survey();
    if (!survey?.expires_at) return null;

    const expirationDate = new Date(survey.expires_at);
    const now = new Date();
    const daysUntilExpiration = Math.floor((expirationDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (expirationDate < now) return 'expired';
    if (daysUntilExpiration <= 7) return 'soon';
    return 'active';
  }

  private showNotification(message: string, type: 'success' | 'error' | 'info' = 'info') {
    this.snackBar.open(message, 'Fermer', {
      duration: 3000,
      panelClass: [`${type}-snackbar`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }
}
