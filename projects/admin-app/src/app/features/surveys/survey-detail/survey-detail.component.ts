// ================================================================
// SURVEY DETAIL COMPONENT - AFRIK SURVEY V2 AVEC DONNÉES ENRICHIES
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

// Services & Models - UTILISER LES TYPES ENRICHIS
import {
  SurveysService,
  SurveyEnriched,
  SurveyAnalytics,
  UpdateSurveyDto,
  SurveyComment
} from 'shared-services';
import { SurveyResponsesComponent } from '@admin/features/surveys/survey-responses/survey-responses.component';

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

  // ✅ State signals avec le type ENRICHI
  surveyId = signal<number | null>(null);
  survey = signal<SurveyEnriched | null>(null);
  analytics = signal<SurveyAnalytics | null>(null);
  comments = signal<SurveyComment[]>([]);
  isLoading = signal(true);
  isUpdating = signal(false);
  activeTab = signal(0);

  // ================================================================
  // ✅ COMPUTED PROPERTIES - UTILISER LES CHAMPS ENRICHIS
  // ================================================================

  // Participation (basé sur les données enrichies)
  participationRate = computed(() => {
    const survey = this.survey();
    return survey?.participation_rate || 0;
  });

  participationProgress = computed(() => {
    const survey = this.survey();
    return survey?.participation_rate || 0;
  });

  // Completion rate (déjà en pourcentage dans les données enrichies)
  completionRate = computed(() => {
    const survey = this.survey();
    return survey?.completion_rate || 0;
  });

  // Participants
  completedParticipants = computed(() => {
    const survey = this.survey();
    return survey?.completed_participants || 0;
  });

  eligibleParticipants = computed(() => {
    const survey = this.survey();
    return survey?.estimated_eligible_count || 0;
  });

  inProgressParticipants = computed(() => {
    const survey = this.survey();
    return survey?.in_progress_participants || 0;
  });

  abandonedParticipants = computed(() => {
    const survey = this.survey();
    return survey?.abandoned_participants || 0;
  });

  // Budget (utiliser les champs enrichis)
  totalBudgetSpent = computed(() => {
    const survey = this.survey();
    return survey?.budget_spent || 0;
  });

  budgetRealisticMax = computed(() => {
    const survey = this.survey();
    return survey?.budget_realistic_max || 0;
  });

  budgetTechnicalMax = computed(() => {
    const survey = this.survey();
    return survey?.budget_technical_max || 0;
  });

  budgetUsageRate = computed(() => {
    const survey = this.survey();
    return survey?.budget_usage_rate || 0;
  });

  budgetEfficiency = computed(() => {
    const survey = this.survey();
    return survey?.budget_efficiency || 0;
  });

  // Performance
  healthScore = computed(() => {
    const survey = this.survey();
    return survey?.health_score || 0;
  });

  performanceStatus = computed(() => {
    const survey = this.survey();
    return survey?.performance_status || 'critical';
  });

  needsBoost = computed(() => {
    const survey = this.survey();
    return survey?.needs_boost || false;
  });

  isOnTrack = computed(() => {
    const survey = this.survey();
    return survey?.is_on_track || false;
  });

  daysToTarget = computed(() => {
    const survey = this.survey();
    return survey?.days_to_target;
  });

  participantsPerDay = computed(() => {
    const survey = this.survey();
    return survey?.participants_per_day || 0;
  });

  abandonmentRate = computed(() => {
    const survey = this.survey();
    return survey?.abandonment_rate || 0;
  });

  // Social
  totalLikes = computed(() => {
    const survey = this.survey();
    return survey?._count?.likes || survey?.like_count || 0;
  });

  totalComments = computed(() => {
    const survey = this.survey();
    return survey?._count?.comments || survey?.comment_count || 0;
  });

  totalShares = computed(() => {
    const survey = this.survey();
    return survey?._count?.shares || survey?.share_count || 0;
  });

  // Durée moyenne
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

  // Score de qualité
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

  // ================================================================
  // ✅ CHARGEMENT DES DONNÉES ENRICHIES
  // ================================================================

  private loadSurveyData() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.router.navigate(['/admin/surveys']);
      return;
    }

    const surveyId = +id;
    this.surveyId.set(surveyId);
    this.isLoading.set(true);

    // ✅ Charger le sondage ENRICHI et autres données
    forkJoin({
      survey: this.surveysService.getEnrichedSurvey(surveyId),
      analytics: this.surveysService.getSurveyAnalytics(surveyId),
      comments: this.surveysService.getComments(surveyId, 1, 5)
    }).pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          console.log('✅ Survey enrichi chargé:', response.survey);

          // Extraire les données depuis la réponse
          const surveyData = response.survey.data || response.survey;

          this.survey.set(surveyData);
          this.analytics.set(response.analytics);
          this.comments.set(response.comments.comments || []);
          this.isLoading.set(false);

          // Log des métriques enrichies pour debug
          console.log('📊 Métriques enrichies:', {
            eligible: surveyData.estimated_eligible_count,
            participationRate: surveyData.participation_rate,
            budgetSpent: surveyData.budget_spent,
            budgetRealistic: surveyData.budget_realistic_max,
            healthScore: surveyData.health_score,
            performanceStatus: surveyData.performance_status
          });
        },
        error: (error) => {
          console.error('Erreur lors du chargement:', error);
          // Fallback: charger le sondage de base
          this.loadSurveyBasic(surveyId);
        }
      });
  }

  private loadSurveyBasic(surveyId: number) {
    this.surveysService.getSurveyById(surveyId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (survey) => {
          // Si on ne peut pas avoir les données enrichies,
          // on utilise le survey de base avec des valeurs par défaut
          const enrichedSurvey: SurveyEnriched = {
            ...survey,
            estimated_eligible_count: survey.max_participants,
            participation_rate: 0,
            completion_rate: survey.completion_rate * 100,
            is_on_track: false,
            needs_boost: false,
            budget_spent: (survey.completed_participants || 0) * survey.points_reward,
            budget_realistic_max: survey.max_participants * survey.points_reward,
            budget_technical_max: survey.max_participants * survey.points_reward,
            budget_usage_rate: 0,
            budget_efficiency: 0,
            targeting_effectiveness: 0,
            days_to_target: null,
            participants_per_day: 0,
            abandonment_rate: 0,
            health_score: 0,
            performance_status: 'critical'
          };

          this.survey.set(enrichedSurvey);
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
          // Recharger les données enrichies après mise à jour
          this.loadSurveyData();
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

  exportData(format: 'csv' | 'json' | 'xlsx' = 'xlsx') {
    const surveyId = this.surveyId();
    if (!surveyId) return;

    this.showNotification('Export en cours...', 'info');

    this.surveysService.exportSurveyResponses(surveyId, { format })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (blob) => {
          // Créer l'URL et télécharger
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;

          // Nom du fichier
          const surveyTitle = this.survey()?.title || 'survey';
          const sanitizedTitle = surveyTitle
            .replace(/[^a-zA-Z0-9àâäéèêëïîôùûüç\s-]/g, '')
            .replace(/\s+/g, '_')
            .substring(0, 50);
          const timestamp = new Date().toISOString().split('T')[0];

          link.download = `${sanitizedTitle}_reponses_${timestamp}.${format}`;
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

  // ================================================================
  // MÉTHODES HELPER
  // ================================================================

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

  getCategoryIcon(category: SurveyEnriched['category']): string {
    if (!category) return 'category';

    // Extraire l'icône de l'objet category
    if (typeof category === 'object' && category.icon) {
      return category.icon;
    }

    return 'category';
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

  getPerformanceClass(): string {
    const status = this.performanceStatus();
    const classMap = {
      'excellent': 'performance-excellent',
      'good': 'performance-good',
      'needs-attention': 'performance-warning',
      'critical': 'performance-critical'
    };
    return classMap[status] || 'performance-default';
  }

  getPerformanceIcon(): string {
    const status = this.performanceStatus();
    const iconMap = {
      'excellent': 'star',
      'good': 'thumb_up',
      'needs-attention': 'warning',
      'critical': 'error'
    };
    return iconMap[status] || 'help';
  }

  getPerformanceLabel(): string {
    const status = this.performanceStatus();
    const labelMap = {
      'excellent': 'Excellent',
      'good': 'Bon',
      'needs-attention': 'Attention requise',
      'critical': 'Critique'
    };
    return labelMap[status] || 'Inconnu';
  }

  formatDaysToTarget(): string {
    const days = this.daysToTarget();
    if (days === null) return 'N/A';
    if (days === 0) return 'Objectif atteint';
    if (days === 1) return '1 jour';
    if (days! < 7) return `${days} jours`;
    if (days! < 30) {
      const weeks = Math.ceil(days! / 7);
      return `${weeks} semaine${weeks > 1 ? 's' : ''}`;
    }
    const months = Math.ceil(days! / 30);
    return `${months} mois`;
  }

  getBudgetStatusClass(): string {
    const usage = this.budgetUsageRate();
    if (usage < 50) return 'budget-low';
    if (usage < 70) return 'budget-medium';
    if (usage < 90) return 'budget-high';
    return 'budget-critical';
  }

  getBudgetProgressColor(): 'primary' | 'accent' | 'warn' {
    const usage = this.budgetUsageRate();
    if (usage > 80) return 'warn';
    if (usage > 60) return 'accent';
    return 'primary';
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
