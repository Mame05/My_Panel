// survey-responses.component.ts - VERSION CORRIGÉE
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
import { MatSortModule, Sort } from '@angular/material/sort';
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

// Services
import { SurveysService } from 'shared-services';

// Interfaces pour les réponses
interface UserSurveyResponse {
  id: number;
  user_id: number;
  survey_id: number;
  status: 'in_progress' | 'completed' | 'abandoned';
  response_data: any; // Format SurveyJS
  completion_percent: number;
  started_at: string;
  completed_at?: string;
  duration_seconds?: number;
  quality_score?: number;
  xp_awarded?: number;
  points_awarded?: number;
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
    MatCheckbox
  ],
  templateUrl: './survey-responses.component.html',
  styleUrls: ['./survey-responses.component.scss']
})
export class SurveyResponsesComponent implements OnInit, OnDestroy {
  // Utiliser setter/getter pour surveyId
  private _surveyId: number | null = null;

  @Input()
  set surveyId(value: number | null) {
    console.log('SurveyId setter called with:', value);
    this._surveyId = value;
    if (value && !this.isInitialLoad) {
      // Charger les données seulement si c'est après l'init
      this.loadResponses();
    }
  }
  get surveyId(): number | null {
    return this._surveyId;
  }

  @Input() surveyDefinition: any; // Definition SurveyJS

  private surveysService = inject(SurveysService);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);
  private destroy$ = new Subject<void>();
  private isInitialLoad = true;

  // État
  responses = signal<UserSurveyResponse[]>([]);
  filteredResponses = signal<UserSurveyResponse[]>([]);
  isLoading = signal(false);
  selectedResponse = signal<UserSurveyResponse | null>(null);

  // Pagination
  pageSize = signal(10);
  currentPage = signal(0);
  totalResponses = signal(0);

  // Filtres - Stockage des valeurs actuelles
  statusFilter = signal<string>('completed'); // Par défaut on veut les complétés
  searchQuery = signal('');

  // Vue
  viewMode = signal<'table' | 'cards'>('table');

  // Statistiques calculées localement sur les données chargées
  totalCompleted = computed(() => {
    const responses = this.responses();
    return responses.filter(r => r.status === 'completed').length;
  });

  averageQuality = computed(() => {
    const responses = this.responses();
    const completed = responses.filter(r => r.status === 'completed' && r.quality_score !== null);
    if (!completed.length) return 0;
    const sum = completed.reduce((acc, r) => acc + (r.quality_score || 0), 0);
    return sum / completed.length;
  });

  averageTime = computed(() => {
    const responses = this.responses();
    const withTime = responses.filter(r => r.duration_seconds);
    if (!withTime.length) return 0;
    const totalSeconds = withTime.reduce((sum, r) => sum + (r.duration_seconds || 0), 0);
    return Math.round(totalSeconds / withTime.length / 60);
  });

  // Colonnes du tableau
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

  ngOnInit() {
    console.log('SurveyResponsesComponent initialized');
    this.isInitialLoad = false;

    // Charger si surveyId est déjà défini
    if (this._surveyId) {
      this.loadResponses();
    }
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadResponses() {
    // Validation
    if (!this._surveyId) {
      console.error('Survey ID is required');
      return;
    }

    // Éviter les requêtes multiples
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

    // Appel avec TOUS les paramètres dans le BON ORDRE
    this.surveysService.getSurveyResponses(
      this._surveyId,                          // surveyId
      this.currentPage() + 1,                  // page (base 1 pour le backend)
      this.pageSize(),                         // limit
      this.statusFilter() !== 'all' ? this.statusFilter() : undefined,  // status (optionnel)
      this.searchQuery() || undefined,         // search (optionnel)
      true                                      // includeUser
    ).pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          console.log('Responses received:', data);

          // Gérer différentes structures de réponse
          if (data && data.data) {
            this.responses.set(data.data);
            this.filteredResponses.set(data.data);

            // Mise à jour de la pagination
            if (data.pagination) {
              this.totalResponses.set(data.pagination.total);
            }
          } else if (Array.isArray(data)) {
            // Si le backend retourne directement un tableau
            this.responses.set(data);
            this.filteredResponses.set(data);
            this.totalResponses.set(data.length);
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

  // Méthodes de gestion des filtres - DÉCLENCHENT LE BACKEND
  onSearchChange(value: string) {
    console.log('Search changed:', value);
    this.searchQuery.set(value);
    this.currentPage.set(0); // Reset to first page
    this.loadResponses(); // Reload from backend
  }

  onStatusChange(value: string) {
    console.log('Status changed:', value);
    this.statusFilter.set(value);
    this.currentPage.set(0); // Reset to first page
    this.loadResponses(); // Reload from backend
  }

  onPageChange(event: PageEvent) {
    console.log('Page changed:', event);
    this.currentPage.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadResponses(); // Reload from backend
  }

  // Reset des filtres
  resetFilters() {
    this.statusFilter.set('all');
    this.searchQuery.set('');
    this.currentPage.set(0);
    this.loadResponses();
  }

  viewResponseDetails(response: UserSurveyResponse) {
    this.selectedResponse.set(response);
    this.openResponseDialog(response);
  }

  openResponseDialog(response: UserSurveyResponse) {
    console.log('Réponses détaillées:', response.response_data);

    // Importer dynamiquement le dialog
    import('../response-detail-dialog/response-detail-dialog.component').then(({ ResponseDetailDialogComponent }) => {
      const dialogRef = this.dialog.open(ResponseDetailDialogComponent, {
        width: '900px',
        maxWidth: '95vw',
        maxHeight: '90vh',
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

  parseAndDisplayResponses(response: UserSurveyResponse) {
    const surveyQuestions = this.extractQuestionsFromDefinition();
    const userAnswers = response.response_data;

    console.log('Questions du sondage:', surveyQuestions);
    console.log('Réponses de l\'utilisateur:', userAnswers);

    const formattedResponses = surveyQuestions.map(question => {
      const answer = userAnswers[question.name];
      return {
        question: question.title,
        type: question.type,
        answer: this.formatAnswer(answer, question),
        questionName: question.name
      };
    });

    console.log('Réponses formatées:', formattedResponses);
    this.showResponseDetails(response, formattedResponses);
  }

  extractQuestionsFromDefinition(): SurveyQuestion[] {
    if (!this.surveyDefinition) return [];

    const questions: SurveyQuestion[] = [];

    if (this.surveyDefinition.pages) {
      this.surveyDefinition.pages.forEach((page: any) => {
        if (page.elements) {
          page.elements.forEach((element: any) => {
            questions.push({
              name: element.name,
              title: element.title || element.name,
              type: element.type,
              choices: element.choices
            });
          });
        }
      });
    } else if (this.surveyDefinition.elements) {
      this.surveyDefinition.elements.forEach((element: any) => {
        questions.push({
          name: element.name,
          title: element.title || element.name,
          type: element.type,
          choices: element.choices
        });
      });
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
        return answer.toString();
    }
  }

  showResponseDetails(response: UserSurveyResponse, formattedResponses: any[]) {
    const details = formattedResponses.map(r =>
      `${r.question}: ${r.answer}`
    ).join('\n');

    alert(`Réponses de ${response.user?.firstname} ${response.user?.lastname}:\n\n${details}`);
  }

  exportResponse(response: UserSurveyResponse) {
    const data = {
      user: `${response.user?.firstname} ${response.user?.lastname}`,
      email: response.user?.email,
      status: response.status,
      started: response.started_at,
      completed: response.completed_at,
      duration: response.duration_seconds ? `${Math.round(response.duration_seconds / 60)} min` : 'N/A',
      quality: response.quality_score ? `${(response.quality_score * 100).toFixed(1)}%` : 'N/A',
      responses: response.response_data
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `response-${response.id}-${Date.now()}.json`;
    link.click();
    window.URL.revokeObjectURL(url);
  }

  exportAllResponses() {
    if (!this._surveyId) {
      console.error('Survey ID is required');
      return;
    }

    this.surveysService.exportSurveyData(this._surveyId, { format: 'xlsx' })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (blob) => {
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `survey-${this._surveyId}-responses-${Date.now()}.xlsx`;
          link.click();
          window.URL.revokeObjectURL(url);
          this.showNotification('Export réussi', 'success');
        },
        error: (error) => {
          console.error('Erreur lors de l\'export:', error);
          this.showNotification('Erreur lors de l\'export', 'error');
        }
      });
  }

  deleteResponse(response: UserSurveyResponse) {
    if (confirm(`Êtes-vous sûr de vouloir supprimer cette réponse ?`)) {
      console.log('Suppression de la réponse:', response.id);
      // TODO: Implémenter la suppression via l'API
    }
  }

  // Méthodes utilitaires pour l'affichage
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
    if (!score) return '';
    if (score >= 0.9) return 'success';
    if (score >= 0.7) return 'primary';
    if (score >= 0.5) return 'warning';
    return 'error';
  }

  formatDuration(seconds: number | undefined): string {
    if (!seconds) return 'N/A';
    const minutes = Math.round(seconds / 60);
    return `${minutes} min`;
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

  private showNotification(message: string, type: 'success' | 'error' | 'info' = 'info') {
    this.snackBar.open(message, 'Fermer', {
      duration: 3000,
      panelClass: [`${type}-snackbar`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }
}
