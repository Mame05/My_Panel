// ================================================================
// survey-responses.component.ts - VERSION COMPLÈTE CORRIGÉE
// ================================================================
// Fichier: projects/admin-app/src/app/features/surveys/survey-responses/survey-responses.component.ts

import {
  Component,
  Input,
  OnInit,
  OnDestroy,
  signal,
  computed,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';

// Material Imports
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatCardModule } from '@angular/material/card';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatDividerModule } from '@angular/material/divider';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatTabsModule } from '@angular/material/tabs';
import { FormsModule } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

// Services
import { SurveysService } from 'shared-services';

// ════════════════════════════════════════════════════════════
// INTERFACES
// ════════════════════════════════════════════════════════════

interface UserSurveyResponse {
  id: number;
  user_id: number;
  survey_id: number;
  status: 'in_progress' | 'completed' | 'abandoned';
  response_data: any;
  completion_percent: number;
  started_at: string;
  completed_at?: string;
  duration_seconds?: number;
  quality_score?: number;
  xp_awarded?: number;
  points_awarded?: number;
  is_valid?: boolean | null;
  user?: {
    id: number;
    firstname: string;
    lastname: string;
    email: string;
    gender?: string;
    age?: number;
    city?: string;
    country?: { name: string; code: string };
  };
}

interface SurveyQuestion {
  name: string;
  title: string;
  type: string;
  choices?: any[];
}

interface GlobalStats {
  totalResponses: number;
  completed: number;
  inProgress: number;
  abandoned: number;
  avgQualityScore: number;
  avgDurationMinutes: number;
  totalPointsDistributed: number;
}

// ════════════════════════════════════════════════════════════
// COMPOSANT
// ════════════════════════════════════════════════════════════

@Component({
  selector: 'app-survey-responses',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatIconModule,
    MatButtonModule,
    MatChipsModule,
    MatTooltipModule,
    MatProgressBarModule,
    MatCardModule,
    MatExpansionModule,
    MatDividerModule,
    MatMenuModule,
    MatBadgeModule,
    MatSnackBarModule,
    MatDialogModule,
    MatTabsModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    FormsModule,
    MatCheckbox,
    MatProgressSpinnerModule
  ],
  templateUrl: './survey-responses.component.html',
  styleUrls: ['./survey-responses.component.scss']
})
export class SurveyResponsesComponent implements OnInit, OnDestroy {

  // ════════════════════════════════════════════════════════════
  // INPUTS
  // ════════════════════════════════════════════════════════════

  private _surveyId: number | null = null;
  private _surveyTitle: string = '';

  @Input()
  set surveyId(value: number | null) {
    console.log('SurveyId setter called with:', value);
    this._surveyId = value;
    if (value && !this.isInitialLoad) {
      this.loadResponses();
    }
  }
  get surveyId(): number | null {
    return this._surveyId;
  }

  @Input()
  set surveyTitle(value: string) {
    this._surveyTitle = value || '';
  }
  get surveyTitle(): string {
    return this._surveyTitle;
  }

  @Input() surveyDefinition: any;

  // ════════════════════════════════════════════════════════════
  // SERVICES & LIFECYCLE
  // ════════════════════════════════════════════════════════════

  private surveysService = inject(SurveysService);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);
  private destroy$ = new Subject<void>();
  private isInitialLoad = true;

  // ════════════════════════════════════════════════════════════
  // ÉTAT - SIGNALS
  // ════════════════════════════════════════════════════════════

  // Données de la page courante
  responses = signal<UserSurveyResponse[]>([]);
  filteredResponses = signal<UserSurveyResponse[]>([]);

  // États de chargement
  isLoading = signal(false);
  isExporting = signal(false);

  // Sélection
  selectedResponse = signal<UserSurveyResponse | null>(null);

  // Pagination
  pageSize = signal(10);
  currentPage = signal(0);
  totalResponses = signal(0);

  // Filtres
  statusFilter = signal<string>('all');
  searchQuery = signal('');

  // Vue
  viewMode = signal<'table' | 'cards'>('table');

  // ✅ STATS GLOBALES du backend (pas calculées sur la page)
  globalStats = signal<GlobalStats>({
    totalResponses: 0,
    completed: 0,
    inProgress: 0,
    abandoned: 0,
    avgQualityScore: 0,
    avgDurationMinutes: 0,
    totalPointsDistributed: 0
  });

  // ════════════════════════════════════════════════════════════
  // COMPUTED - Utilisent les stats globales du backend
  // ════════════════════════════════════════════════════════════

  // ✅ Ces computed utilisent les stats GLOBALES, pas les données de la page
  totalCompleted = computed(() => this.globalStats().completed);
  totalInProgress = computed(() => this.globalStats().inProgress);
  totalAbandoned = computed(() => this.globalStats().abandoned);
  averageQuality = computed(() => this.globalStats().avgQualityScore);
  averageTime = computed(() => this.globalStats().avgDurationMinutes);
  totalPointsDistributed = computed(() => this.globalStats().totalPointsDistributed);

  // ════════════════════════════════════════════════════════════
  // COLONNES DU TABLEAU
  // ════════════════════════════════════════════════════════════

  displayedColumns = [
    'select',
    'user',
    'status',
    'progress',
    'quality',
    'duration',
    'date',
    'rewards',
    'actions'
  ];

  // ════════════════════════════════════════════════════════════
  // LIFECYCLE HOOKS
  // ════════════════════════════════════════════════════════════

  ngOnInit() {
    console.log('SurveyResponsesComponent initialized');
    this.isInitialLoad = false;

    if (this._surveyId) {
      this.loadResponses();
    }
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ════════════════════════════════════════════════════════════
  // 📥 CHARGEMENT DES DONNÉES
  // ════════════════════════════════════════════════════════════

  loadResponses() {
    if (!this._surveyId) {
      console.error('Survey ID is required');
      return;
    }

    if (this.isLoading()) {
      console.log('Already loading, skipping...');
      return;
    }

    console.log('Loading responses with params:', {
      surveyId: this._surveyId,
      page: this.currentPage() + 1,
      pageSize: this.pageSize(),
      status: this.statusFilter(),
      search: this.searchQuery()
    });

    this.isLoading.set(true);

    this.surveysService.getSurveyResponses(
      this._surveyId,
      this.currentPage() + 1,
      this.pageSize(),
      this.statusFilter() !== 'all' ? this.statusFilter() : undefined,
      this.searchQuery() || undefined,
      true
    ).pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          console.log('Responses received:', data);

          if (data && data.data) {
            // Stocker les réponses de la page courante
            this.responses.set(data.data);
            this.filteredResponses.set(data.data);

            // Mise à jour de la pagination
            if (data.pagination) {
              this.totalResponses.set(data.pagination.total);
            }

            // ✅ IMPORTANT : Utiliser les stats GLOBALES du backend
            if (data.stats) {
              this.globalStats.set({
                totalResponses: data.stats.totalResponses || 0,
                completed: data.stats.statusBreakdown?.completed || 0,
                inProgress: data.stats.statusBreakdown?.in_progress || 0,
                abandoned: data.stats.statusBreakdown?.abandoned || 0,
                avgQualityScore: data.stats.avgQualityScore || 0,
                avgDurationMinutes: data.stats.avgDurationMinutes || 0,
                totalPointsDistributed: data.stats.totalPointsDistributed || 0
              });

              console.log('✅ Global stats loaded:', this.globalStats());
            } else {
              // Fallback si pas de stats du backend
              console.warn('⚠️ No stats from backend, using pagination total');
              this.globalStats.update(stats => ({
                ...stats,
                totalResponses: data.pagination?.total || 0
              }));
            }

          } else if (Array.isArray(data)) {
            // Fallback si le backend retourne directement un tableau
            this.responses.set(data);
            this.filteredResponses.set(data);
            this.totalResponses.set(data.length);

            // Calculer les stats localement (fallback)
            this.globalStats.set({
              totalResponses: data.length,
              completed: data.filter(r => r.status === 'completed').length,
              inProgress: data.filter(r => r.status === 'in_progress').length,
              abandoned: data.filter(r => r.status === 'abandoned').length,
              avgQualityScore: this.calculateAvgQuality(data),
              avgDurationMinutes: this.calculateAvgDuration(data),
              totalPointsDistributed: this.calculateTotalPoints(data)
            });

            console.log('✅ Stats calculated locally:', this.globalStats());
          }

          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Erreur lors du chargement des réponses:', error);
          this.showNotification('Erreur lors du chargement', 'error');
          this.isLoading.set(false);
        }
      });
  }

  // ════════════════════════════════════════════════════════════
  // 📊 CALCULS FALLBACK (si backend ne retourne pas les stats)
  // ════════════════════════════════════════════════════════════

  private calculateAvgQuality(responses: UserSurveyResponse[]): number {
    const completed = responses.filter(r => r.status === 'completed' && r.quality_score !== null && r.quality_score !== undefined);
    if (!completed.length) return 0;
    const sum = completed.reduce((acc, r) => acc + (r.quality_score || 0), 0);
    return sum / completed.length;
  }

  private calculateAvgDuration(responses: UserSurveyResponse[]): number {
    const withTime = responses.filter(r => r.duration_seconds);
    if (!withTime.length) return 0;
    const totalSeconds = withTime.reduce((sum, r) => sum + (r.duration_seconds || 0), 0);
    return Math.round(totalSeconds / withTime.length / 60);
  }

  private calculateTotalPoints(responses: UserSurveyResponse[]): number {
    return responses
      .filter(r => r.status === 'completed')
      .reduce((sum, r) => sum + (r.points_awarded || 0), 0);
  }

  // ════════════════════════════════════════════════════════════
  // 📤 EXPORT
  // ════════════════════════════════════════════════════════════

  /**
   * Export Excel/CSV/JSON professionnel
   */
  exportAllResponses(format: 'xlsx' | 'csv' | 'json' = 'xlsx') {
    if (!this._surveyId) {
      this.showNotification('ID du sondage requis', 'error');
      return;
    }

    // Vérifier qu'il y a des réponses complètes
    if (this.totalCompleted() === 0) {
      this.showNotification('Aucune réponse complète à exporter', 'warning');
      return;
    }

    this.isExporting.set(true);
    this.showNotification(`Export ${format.toUpperCase()} en cours...`, 'info');

    this.surveysService.exportSurveyResponses(this._surveyId, { format })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (blob) => {
          // Créer l'URL et télécharger
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;

          // Nom du fichier
          const surveyTitle = this._surveyTitle || `survey-${this._surveyId}`;
          const sanitizedTitle = surveyTitle
            .replace(/[^a-zA-Z0-9àâäéèêëïîôùûüç\s-]/g, '')
            .replace(/\s+/g, '_')
            .substring(0, 50);
          const timestamp = new Date().toISOString().split('T')[0];

          link.download = `${sanitizedTitle}_reponses_${timestamp}.${format}`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);

          window.URL.revokeObjectURL(url);
          this.isExporting.set(false);
          this.showNotification(
            `Export ${format.toUpperCase()} réussi ! ${this.totalCompleted()} réponses exportées.`,
            'success'
          );
        },
        error: (error) => {
          console.error('Erreur lors de l\'export:', error);
          this.isExporting.set(false);
          this.showNotification('Erreur lors de l\'export', 'error');
        }
      });
  }

  /**
   * Export d'une réponse individuelle en JSON
   */
  exportResponse(response: UserSurveyResponse) {
    const data = {
      id: response.id,
      participant: {
        name: `${response.user?.firstname || ''} ${response.user?.lastname || ''}`.trim(),
        email: response.user?.email,
        city: response.user?.city,
        country: response.user?.country?.name
      },
      status: response.status,
      dates: {
        started: response.started_at,
        completed: response.completed_at
      },
      metrics: {
        duration_minutes: response.duration_seconds ? Math.round(response.duration_seconds / 60) : null,
        quality_score: response.quality_score ? `${(response.quality_score * 100).toFixed(1)}%` : null,
        completion: `${(response.completion_percent * 100).toFixed(0)}%`
      },
      rewards: {
        xp: response.xp_awarded,
        points: response.points_awarded
      },
      responses: response.response_data
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reponse-${response.id}-${response.user?.firstname || 'anonyme'}.json`;
    link.click();
    window.URL.revokeObjectURL(url);

    this.showNotification('Réponse exportée', 'success');
  }

  // ════════════════════════════════════════════════════════════
  // 🔍 FILTRAGE ET PAGINATION
  // ════════════════════════════════════════════════════════════

  onSearchChange(value: string) {
    console.log('Search changed:', value);
    this.searchQuery.set(value);
    this.currentPage.set(0);
    this.loadResponses();
  }

  onStatusChange(value: string) {
    console.log('Status changed:', value);
    this.statusFilter.set(value);
    this.currentPage.set(0);
    this.loadResponses();
  }

  onPageChange(event: PageEvent) {
    console.log('Page changed:', event);
    this.currentPage.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadResponses();
  }

  resetFilters() {
    this.statusFilter.set('all');
    this.searchQuery.set('');
    this.currentPage.set(0);
    this.loadResponses();
  }

  // ════════════════════════════════════════════════════════════
  // 👁️ DÉTAILS ET ACTIONS
  // ════════════════════════════════════════════════════════════

  viewResponseDetails(response: UserSurveyResponse) {
    this.selectedResponse.set(response);
    this.openResponseDialog(response);
  }

  openResponseDialog(response: UserSurveyResponse) {
    console.log('Réponses détaillées:', response.response_data);

    import('../response-detail-dialog/response-detail-dialog.component').then(({ ResponseDetailDialogComponent }) => {
      const dialogRef = this.dialog.open(ResponseDetailDialogComponent, {
        width: '900px',
        maxWidth: '95vw',
        maxHeight: '90vh',
        panelClass: 'response-detail-dialog',
        data: {
          response: response,
          surveyDefinition: this.surveyDefinition
        }
      });

      dialogRef.afterClosed().subscribe(result => {
        console.log('Dialog fermé');
      });
    });
  }

  deleteResponse(response: UserSurveyResponse) {
    const userName = `${response.user?.firstname || ''} ${response.user?.lastname || ''}`.trim() || 'cet utilisateur';

    if (confirm(`Êtes-vous sûr de vouloir supprimer cette réponse de ${userName} ?`)) {
      console.log('Suppression de la réponse:', response.id);
      // TODO: Implémenter la suppression via l'API
      this.showNotification('Fonctionnalité à implémenter', 'info');
    }
  }

  // ════════════════════════════════════════════════════════════
  // 🎨 MÉTHODES UTILITAIRES D'AFFICHAGE
  // ════════════════════════════════════════════════════════════

  extractQuestionsFromDefinition(): SurveyQuestion[] {
    if (!this.surveyDefinition) return [];

    const questions: SurveyQuestion[] = [];

    const processElement = (element: any) => {
      if (!element?.name) return;

      // Ignorer les éléments visuels
      const ignoredTypes = ['html', 'image', 'expression'];
      if (ignoredTypes.includes(element.type)) return;

      questions.push({
        name: element.name,
        title: element.title || element.name,
        type: element.type,
        choices: element.choices
      });
    };

    if (this.surveyDefinition.pages) {
      this.surveyDefinition.pages.forEach((page: any) => {
        if (page.elements) {
          page.elements.forEach((element: any) => {
            if (element.type === 'panel' && element.elements) {
              element.elements.forEach((panelElement: any) => processElement(panelElement));
            } else {
              processElement(element);
            }
          });
        }
      });
    } else if (this.surveyDefinition.elements) {
      this.surveyDefinition.elements.forEach((element: any) => processElement(element));
    }

    return questions;
  }

  formatAnswer(answer: any, question: SurveyQuestion): string {
    if (answer === null || answer === undefined) return 'Non répondu';

    switch (question.type) {
      case 'radiogroup':
      case 'dropdown':
        if (question.choices) {
          const choice = question.choices.find((c: any) =>
            c.value === answer || c === answer
          );
          return choice?.text || answer.toString();
        }
        return answer.toString();

      case 'checkbox':
      case 'tagbox':
        if (Array.isArray(answer)) {
          return answer.join(', ');
        }
        return answer.toString();

      case 'rating':
        return `${answer} / 5`;

      case 'text':
      case 'comment':
        return answer.toString();

      case 'boolean':
        return answer ? 'Oui' : 'Non';

      case 'matrix':
      case 'matrixdropdown':
      case 'matrixdynamic':
        return JSON.stringify(answer, null, 2);

      default:
        if (typeof answer === 'object') {
          return JSON.stringify(answer);
        }
        return answer.toString();
    }
  }

  getStatusIcon(status: string): string {
    const icons: Record<string, string> = {
      'completed': 'check_circle',
      'in_progress': 'pending',
      'abandoned': 'cancel'
    };
    return icons[status] || 'help';
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      'completed': 'Complété',
      'in_progress': 'En cours',
      'abandoned': 'Abandonné',
      'all': 'Tous'
    };
    return labels[status] || status;
  }

  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      'completed': 'success',
      'in_progress': 'warning',
      'abandoned': 'error'
    };
    return colors[status] || '';
  }

  getQualityColor(score: number | undefined): string {
    if (score === null || score === undefined) return '';
    if (score >= 0.9) return 'success';
    if (score >= 0.7) return 'primary';
    if (score >= 0.5) return 'warning';
    return 'error';
  }

  formatDuration(seconds: number | undefined): string {
    if (!seconds) return 'N/A';
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    }
    return `${secs}s`;
  }

  formatDate(date: string | undefined): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  formatPoints(points: number): string {
    return new Intl.NumberFormat('fr-FR').format(points);
  }

  // ════════════════════════════════════════════════════════════
  // 🔔 NOTIFICATIONS
  // ════════════════════════════════════════════════════════════

  private showNotification(
    message: string,
    type: 'success' | 'error' | 'info' | 'warning' = 'info'
  ) {
    this.snackBar.open(message, 'Fermer', {
      duration: type === 'error' ? 5000 : 3000,
      panelClass: [`snackbar-${type}`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }
}
