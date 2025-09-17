// ================================================================
// SURVEY RESPONSES COMPONENT - VERSION AVEC DONNÉES RÉELLES
// Gestion globale de toutes les réponses sans simulation
// ================================================================

import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed,
  effect
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatMenuModule } from '@angular/material/menu';
import { MatTabsModule } from '@angular/material/tabs';
import { MatBadgeModule } from '@angular/material/badge';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SelectionModel } from '@angular/cdk/collections';
import { Subject, takeUntil, debounceTime, distinctUntilChanged, forkJoin } from 'rxjs';
import { HttpClient, HttpParams } from '@angular/common/http';

// Import du service partagé
import {
  SurveysService,
  Survey,
  UserSurvey,
  UserSurveyStatus
} from 'shared-services';
import {MatDivider} from '@angular/material/divider';

@Component({
  selector: 'app-survey-all-responses',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatCheckboxModule,
    MatChipsModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatMenuModule,
    MatTabsModule,
    MatBadgeModule,
    MatExpansionModule,
    MatSnackBarModule,
    MatDialogModule,
    MatDivider
  ],
  templateUrl: './survey-all-responses.component.html',
  styleUrls: ['./survey-all-responses.component.scss']
})
export class SurveyAllResponsesComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private surveysService = inject(SurveysService);
  private http = inject(HttpClient);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);
  private destroy$ = new Subject<void>();

  // Signals pour l'état
  responses = signal<UserSurvey[]>([]);
  surveys = signal<Survey[]>([]);
  isLoading = signal(false);
  totalResponses = signal(0);
  currentPage = signal(1);
  pageSize = signal(20);
  sortActive = signal('started_at');
  sortDirection = signal<'asc' | 'desc'>('desc');

  // Statistiques
  stats = signal({
    total: 0,
    completed: 0,
    inProgress: 0,
    abandoned: 0,
    avgQuality: 0,
    avgDuration: 0,
    totalPoints: 0,
    pendingValidation: 0
  });

  // Sélection multiple
  selection = new SelectionModel<UserSurvey>(true, []);

  // Colonnes affichées
  displayedColumns: string[] = [
    'select',
    'id',
    'user',
    'survey',
    'status',
    'quality',
    'duration',
    'device',
    'points',
    'startedAt',
    'validation',
    'actions'
  ];

  // Statuts
  statusOptions = Object.values(UserSurveyStatus);

  // Formulaire de filtres
  filterForm: FormGroup = this.fb.group({
    surveyIds: [[]],
    status: [''],
    qualityScoreMin: [null],
    validationStatus: [''],
    deviceType: [''],
    dateFrom: [null],
    dateTo: [null],
    userSearch: ['']
  });

  // Computed values
  hasSelection = computed(() => this.selection.selected.length > 0);
  selectionCount = computed(() => this.selection.selected.length);

  constructor() {
    // Écouter les changements de filtres
    effect(() => {
      this.filterForm.valueChanges
        .pipe(
          debounceTime(500),
          distinctUntilChanged(),
          takeUntil(this.destroy$)
        )
        .subscribe(() => {
          this.currentPage.set(1);
          this.loadResponses();
        });
    });
  }

  ngOnInit(): void {
    this.loadInitialData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ================================================================
  // CHARGEMENT DES DONNÉES RÉELLES
  // ================================================================

  private async loadInitialData(): Promise<void> {
    this.isLoading.set(true);

    try {
      // Charger la liste des sondages pour le filtre
      const surveysResponse = await this.surveysService.getAllSurveys({
        page: 1,
        limit: 100
      }).toPromise();

      if (surveysResponse?.data) {
        // Filtrer uniquement les sondages qui ont des participants
        const surveysWithResponses = surveysResponse.data.filter(survey =>
          survey.current_participants > 0
        );
        this.surveys.set(surveysWithResponses);
      }

      // Charger les réponses
      await this.loadResponses();

    } catch (error) {
      console.error('Erreur lors du chargement initial:', error);
      this.showNotification('Erreur lors du chargement des données', 'error');
    } finally {
      this.isLoading.set(false);
    }
  }

  async loadResponses(): Promise<void> {
    this.isLoading.set(true);

    const filters = this.filterForm.value;

    try {
      // Utiliser l'endpoint global si disponible
      const hasGlobalEndpoint = await this.checkGlobalEndpoint();

      if (hasGlobalEndpoint) {
        await this.loadResponsesFromGlobalEndpoint();
      } else {
        await this.loadResponsesFromSurveys();
      }

    } catch (error) {
      console.error('Erreur chargement des réponses:', error);
      this.showNotification('Erreur lors du chargement des réponses', 'error');
    } finally {
      this.isLoading.set(false);
    }
  }

  // Vérifier si l'endpoint global existe
  private async checkGlobalEndpoint(): Promise<boolean> {
    // Vérifier si la méthode getAllResponses existe dans le service
    return typeof this.surveysService.getAllResponses === 'function';
  }

  // Charger via l'endpoint global (si disponible)
  private async loadResponsesFromGlobalEndpoint(): Promise<void> {
    const filters = this.filterForm.value;

    const params = {
      page: this.currentPage(),
      limit: this.pageSize(),
      sort: this.sortActive(),
      order: this.sortDirection() as 'asc' | 'desc',
      survey_ids: filters.surveyIds?.length > 0 ? filters.surveyIds : undefined,
      status: filters.status || undefined,
      quality_min: filters.qualityScoreMin !== null ? filters.qualityScoreMin : undefined,
      validation: filters.validationStatus || undefined,
      device_type: filters.deviceType || undefined,
      date_from: filters.dateFrom ? filters.dateFrom.toISOString() : undefined,
      date_to: filters.dateTo ? filters.dateTo.toISOString() : undefined,
      search: filters.userSearch || undefined,
      include_user: true,
      include_survey: true
    };

    // Utiliser la méthode getAllResponses du service si elle existe
    if (this.surveysService.getAllResponses) {
      const response = await this.surveysService.getAllResponses(params).toPromise();

      if (response) {
        this.responses.set(response.data);
        this.totalResponses.set(response.pagination.total);
        this.updateStats(response.data);
      }
    }
  }

  // Charger en agrégeant les réponses de chaque sondage
  private async loadResponsesFromSurveys(): Promise<void> {
    const filters = this.filterForm.value;
    let surveysToLoad: Survey[] = [];

    // Déterminer quels sondages charger
    if (filters.surveyIds?.length > 0) {
      surveysToLoad = this.surveys().filter(s =>
        filters.surveyIds.includes(s.id)
      );
    } else {
      // Charger les premiers sondages avec des réponses
      surveysToLoad = this.surveys().slice(0, 10); // Limiter pour performance
    }

    if (surveysToLoad.length === 0) {
      this.responses.set([]);
      this.totalResponses.set(0);
      return;
    }

    // Charger les réponses pour chaque sondage
    const responsesPromises = surveysToLoad.map(survey =>
      this.surveysService.getSurveyResponses(
        survey.id,
        1, // page
        100, // limit par sondage
        filters.status || undefined,
        filters.userSearch || undefined,
        true // include user
      ).toPromise()
    );

    const responsesResults = await Promise.all(responsesPromises);

    // Agréger toutes les réponses
    const allResponses: UserSurvey[] = [];

    responsesResults.forEach((result, index) => {
      if (result?.data) {
        const survey = surveysToLoad[index];
        result.data.forEach((response: UserSurvey) => {
          // Ajouter la référence au survey
          response.survey = survey;
          allResponses.push(response);
        });
      }
    });

    // Filtrage côté client pour les critères non supportés
    let filtered = this.applyClientSideFilters(allResponses, filters);

    // Tri
    filtered = this.sortResponses(filtered);

    // Pagination côté client
    const start = (this.currentPage() - 1) * this.pageSize();
    const end = start + this.pageSize();
    const paginated = filtered.slice(start, end);

    this.responses.set(paginated);
    this.totalResponses.set(filtered.length);
    this.updateStats(filtered);
  }

  private applyClientSideFilters(responses: UserSurvey[], filters: any): UserSurvey[] {
    let filtered = [...responses];

    // Filtre qualité
    if (filters.qualityScoreMin !== null && filters.qualityScoreMin > 0) {
      filtered = filtered.filter(r =>
        (r.quality_score || 0) >= filters.qualityScoreMin
      );
    }

    // Filtre validation
    if (filters.validationStatus) {
      switch(filters.validationStatus) {
        case 'valid':
          filtered = filtered.filter(r => r.is_valid === true);
          break;
        case 'invalid':
          filtered = filtered.filter(r => r.is_valid === false);
          break;
        case 'pending':
          filtered = filtered.filter(r =>
            r.status === UserSurveyStatus.COMPLETED && r.is_valid === null
          );
          break;
      }
    }

    // Filtre device
    if (filters.deviceType) {
      filtered = filtered.filter(r => {
        const deviceInfo = r.device_info as any;
        return deviceInfo?.type === filters.deviceType;
      });
    }

    // Filtre dates
    if (filters.dateFrom) {
      const fromTime = new Date(filters.dateFrom).getTime();
      filtered = filtered.filter(r =>
        new Date(r.started_at).getTime() >= fromTime
      );
    }

    if (filters.dateTo) {
      const toTime = new Date(filters.dateTo).getTime();
      filtered = filtered.filter(r =>
        new Date(r.started_at).getTime() <= toTime
      );
    }

    return filtered;
  }

  private sortResponses(responses: UserSurvey[]): UserSurvey[] {
    return responses.sort((a, b) => {
      let aVal: any, bVal: any;

      switch(this.sortActive()) {
        case 'started_at':
          aVal = new Date(a.started_at).getTime();
          bVal = new Date(b.started_at).getTime();
          break;
        case 'quality':
          aVal = a.quality_score || 0;
          bVal = b.quality_score || 0;
          break;
        case 'duration':
          aVal = a.duration_seconds || 0;
          bVal = b.duration_seconds || 0;
          break;
        case 'points':
          aVal = a.points_awarded || 0;
          bVal = b.points_awarded || 0;
          break;
        default:
          aVal = a.id;
          bVal = b.id;
      }

      const direction = this.sortDirection() === 'asc' ? 1 : -1;
      return aVal > bVal ? direction : -direction;
    });
  }

  private updateStats(responses: UserSurvey[]): void {
    const stats = {
      total: responses.length,
      completed: responses.filter(r => r.status === UserSurveyStatus.COMPLETED).length,
      inProgress: responses.filter(r => r.status === UserSurveyStatus.IN_PROGRESS).length,
      abandoned: responses.filter(r => r.status === UserSurveyStatus.ABANDONED).length,
      avgQuality: 0,
      avgDuration: 0,
      totalPoints: 0,
      pendingValidation: 0
    };

    if (responses.length > 0) {
      const qualityScores = responses
        .filter(r => r.quality_score !== null)
        .map(r => r.quality_score || 0);

      if (qualityScores.length > 0) {
        stats.avgQuality = qualityScores.reduce((a, b) => a + b, 0) / qualityScores.length;
      }

      const durations = responses
        .filter(r => r.duration_seconds !== null)
        .map(r => r.duration_seconds || 0);

      if (durations.length > 0) {
        stats.avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length;
      }

      stats.totalPoints = responses.reduce((sum, r) => sum + (r.points_awarded || 0), 0);

      stats.pendingValidation = responses.filter(r =>
        r.status === UserSurveyStatus.COMPLETED && r.is_valid === null
      ).length;
    }

    this.stats.set(stats);
  }

  // ================================================================
  // ACTIONS
  // ================================================================

  onPageChange(event: PageEvent): void {
    this.currentPage.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadResponses();
  }

  onSortChange(sort: Sort): void {
    this.sortActive.set(sort.active);
    this.sortDirection.set(sort.direction as 'asc' | 'desc' || 'desc');
    this.loadResponses();
  }

  resetFilters(): void {
    this.filterForm.reset({
      surveyIds: [],
      status: '',
      qualityScoreMin: null,
      validationStatus: '',
      deviceType: '',
      dateFrom: null,
      dateTo: null,
      userSearch: ''
    });
  }

  viewDetails(response: UserSurvey): void {
    // Importer dynamiquement le dialog component
    import('./survey-response-detail-dialog.component').then(({ SurveyResponseDetailDialogComponent }) => {
      const dialogRef = this.dialog.open(SurveyResponseDetailDialogComponent, {
        width: '800px',
        maxWidth: '95vw',
        maxHeight: '90vh',
        data: {
          response: response,
          survey: response.survey
        }
      });

      dialogRef.afterClosed().subscribe(result => {
        if (result?.action === 'validate') {
          this.validateResponse(response);
        } else if (result?.action === 'invalidate') {
          this.invalidateResponse(response);
        }
      });
    });
  }

  async validateResponse(response: UserSurvey): Promise<void> {
    try {
      await this.surveysService.validateSurveyResponse(
        response.survey_id,
        response.id,
        true
      ).toPromise();

      response.is_valid = true;
      this.showNotification('Réponse validée', 'success');
    } catch (error) {
      this.showNotification('Erreur lors de la validation', 'error');
    }
  }

  async invalidateResponse(response: UserSurvey): Promise<void> {
    try {
      await this.surveysService.validateSurveyResponse(
        response.survey_id,
        response.id,
        false
      ).toPromise();

      response.is_valid = false;
      this.showNotification('Réponse invalidée', 'success');
    } catch (error) {
      this.showNotification('Erreur lors de l\'invalidation', 'error');
    }
  }

  exportResponse(response: UserSurvey): void {
    const data = JSON.stringify(response, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `response_${response.id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  // Actions en masse
  isAllSelected(): boolean {
    const numSelected = this.selection.selected.length;
    const numRows = this.responses().length;
    return numSelected === numRows && numRows > 0;
  }

  masterToggle(): void {
    if (this.isAllSelected()) {
      this.selection.clear();
    } else {
      this.responses().forEach(row => this.selection.select(row));
    }
  }

  async validateSelected(): Promise<void> {
    const selected = this.selection.selected;
    if (selected.length === 0) return;

    this.isLoading.set(true);

    try {
      const promises = selected.map(response =>
        this.surveysService.validateSurveyResponse(
          response.survey_id,
          response.id,
          true
        ).toPromise()
      );

      await Promise.all(promises);

      selected.forEach(r => r.is_valid = true);
      this.selection.clear();
      this.showNotification(`${selected.length} réponses validées`, 'success');

    } catch (error) {
      this.showNotification('Erreur lors de la validation en masse', 'error');
    } finally {
      this.isLoading.set(false);
    }
  }

  async invalidateSelected(): Promise<void> {
    const selected = this.selection.selected;
    if (selected.length === 0) return;

    this.isLoading.set(true);

    try {
      const promises = selected.map(response =>
        this.surveysService.validateSurveyResponse(
          response.survey_id,
          response.id,
          false
        ).toPromise()
      );

      await Promise.all(promises);

      selected.forEach(r => r.is_valid = false);
      this.selection.clear();
      this.showNotification(`${selected.length} réponses invalidées`, 'success');

    } catch (error) {
      this.showNotification('Erreur lors de l\'invalidation en masse', 'error');
    } finally {
      this.isLoading.set(false);
    }
  }

  exportSelected(format: 'json' | 'excel' | 'powerbi' = 'json'): void {
    const selected = this.selection.selected;
    if (selected.length === 0) return;

    if (format === 'json') {
      const data = JSON.stringify(selected, null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `responses_export_${Date.now()}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } else {
      // TODO: Implémenter export Excel/PowerBI
      this.showNotification('Export Excel/PowerBI à implémenter', 'info');
    }
  }

  // Méthode pour exporter toutes les réponses (utilisée dans le HTML)
  exportAll(format: 'json' | 'csv' | 'excel' = 'json'): void {
    // Export de toutes les réponses filtrées
    const allResponses = this.responses();
    if (allResponses.length === 0) {
      this.showNotification('Aucune donnée à exporter', 'warning');
      return;
    }

    if (format === 'json') {
      const data = JSON.stringify(allResponses, null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `all_responses_${Date.now()}.json`;
      link.click();
      URL.revokeObjectURL(url);
      this.showNotification('Export JSON réussi', 'success');
    } else {
      // TODO: Implémenter export CSV/Excel
      this.showNotification(`Export ${format.toUpperCase()} à implémenter`, 'info');
    }
  }

  // ================================================================
  // HELPERS
  // ================================================================

  getStatusColor(status: UserSurveyStatus): string {
    switch (status) {
      case UserSurveyStatus.COMPLETED:
        return 'primary';
      case UserSurveyStatus.IN_PROGRESS:
        return 'accent';
      case UserSurveyStatus.ABANDONED:
        return 'warn';
      default:
        return '';
    }
  }

  getStatusIcon(status: UserSurveyStatus): string {
    switch (status) {
      case UserSurveyStatus.COMPLETED:
        return 'check_circle';
      case UserSurveyStatus.IN_PROGRESS:
        return 'pending';
      case UserSurveyStatus.ABANDONED:
        return 'cancel';
      default:
        return 'help_outline';
    }
  }

  getQualityColor(score: number): string {
    if (score >= 80) return 'primary';
    if (score >= 60) return 'accent';
    if (score >= 40) return 'warn';
    return 'error';
  }

  formatDuration(seconds: number): string {
    if (!seconds) return '-';
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}m ${secs}s`;
  }

  formatDate(date: string | Date): string {
    if (!date) return '-';
    return new Date(date).toLocaleString('fr-FR');
  }

  getUserDisplay(response: UserSurvey): string {
    if (response.user) {
      const user = response.user as any;
      return `${user.firstname} ${user.lastname}`;
    }
    return `User #${response.user_id}`;
  }

  getSurveyTitle(response: UserSurvey): string {
    if (response.survey) {
      return response.survey.title;
    }
    return `Survey #${response.survey_id}`;
  }

  getDeviceType(response: UserSurvey): string {
    const deviceInfo = response.device_info as any;
    return deviceInfo?.type || 'Unknown';
  }

  getDeviceIcon(response: UserSurvey): string {
    const deviceInfo = response.device_info as any;
    const type = deviceInfo?.type?.toLowerCase();

    if (type?.includes('mobile')) return 'smartphone';
    if (type?.includes('tablet')) return 'tablet';
    if (type?.includes('desktop')) return 'computer';
    return 'devices';
  }

  private showNotification(message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info'): void {
    // Map warning to a valid Material snackbar class
    const snackType = type === 'warning' ? 'warn' : type;
    this.snackBar.open(message, 'Fermer', {
      duration: 4000,
      panelClass: [`snack-${snackType}`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }
}
