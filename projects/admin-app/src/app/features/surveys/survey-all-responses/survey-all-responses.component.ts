// ================================================================
// SURVEY ALL RESPONSES COMPONENT - VERSION SIMPLIFIÉE ET CORRIGÉE
// ================================================================
// Fichier: projects/admin-app/src/app/features/surveys/survey-all-responses/survey-all-responses.component.ts

import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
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
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDivider } from '@angular/material/divider';
import { SelectionModel } from '@angular/cdk/collections';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';

// Services
import {
  SurveysService,
  Survey,
  UserSurvey,
  UserSurveyStatus
} from 'shared-services';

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
    MatCheckboxModule,
    MatChipsModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatMenuModule,
    MatSnackBarModule,
    MatDialogModule,
    MatDivider
  ],
  templateUrl: './survey-all-responses.component.html',
  styleUrls: ['./survey-all-responses.component.scss']
})
export class SurveyAllResponsesComponent implements OnInit, OnDestroy {
  // ════════════════════════════════════════════════════════════
  // 🔧 SERVICES
  // ════════════════════════════════════════════════════════════
  private surveysService = inject(SurveysService);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);
  private destroy$ = new Subject<void>();

  // ════════════════════════════════════════════════════════════
  // 📊 STATE SIGNALS
  // ════════════════════════════════════════════════════════════
  responses = signal<UserSurvey[]>([]);
  surveys = signal<Survey[]>([]);
  isLoading = signal(false);
  totalResponses = signal(0);
  currentPage = signal(0); // Base 0 pour Material
  pageSize = signal(20);
  sortActive = signal('started_at');
  sortDirection = signal<'asc' | 'desc'>('desc');

  // Stats simplifiées (4 au lieu de 8)
  stats = signal({
    total: 0,
    completed: 0,
    avgQuality: 0,
    pendingValidation: 0
  });

  // Sélection
  selection = new SelectionModel<UserSurvey>(true, []);

  // Colonnes RÉDUITES (8 au lieu de 12)
  displayedColumns: string[] = [
    'select',
    'user',
    'survey',
    'status',
    'quality',
    'date',
    'validation',
    'actions'
  ];

  // ════════════════════════════════════════════════════════════
  // 🎛️ FILTRES SIMPLIFIÉS (4 au lieu de 8) - AVEC TYPES CORRECTS
  // ════════════════════════════════════════════════════════════
  surveyFilter = new FormControl<number[]>([]);
  statusFilter = new FormControl<string>('');

  // ✅ CORRECTION : Typer avec le bon type union
  validationFilter = new FormControl<'valid' | 'invalid' | 'pending' | ''>('');

  searchControl = new FormControl('');

  statusOptions = Object.values(UserSurveyStatus);

  // ════════════════════════════════════════════════════════════
  // 📈 COMPUTED
  // ════════════════════════════════════════════════════════════
  hasSelection = computed(() => this.selection.selected.length > 0);
  selectionCount = computed(() => this.selection.selected.length);

  // ════════════════════════════════════════════════════════════
  // 🚀 LIFECYCLE
  // ════════════════════════════════════════════════════════════
  ngOnInit(): void {
    console.log('✅ SurveyAllResponsesComponent initialized');
    this.setupFilters();
    this.loadInitialData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ════════════════════════════════════════════════════════════
  // 🎛️ SETUP FILTRES AVEC DEBOUNCE
  // ════════════════════════════════════════════════════════════
  private setupFilters(): void {
    // Debounce sur la recherche (500ms)
    this.searchControl.valueChanges
      .pipe(
        debounceTime(500),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        console.log('🔍 Search changed:', this.searchControl.value);
        this.currentPage.set(0);
        this.loadResponses();
      });

    // Rechargement immédiat pour les autres filtres
    this.surveyFilter.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        console.log('📋 Survey filter changed:', this.surveyFilter.value);
        this.currentPage.set(0);
        this.loadResponses();
      });

    this.statusFilter.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        console.log('📊 Status filter changed:', this.statusFilter.value);
        this.currentPage.set(0);
        this.loadResponses();
      });

    this.validationFilter.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        console.log('✅ Validation filter changed:', this.validationFilter.value);
        this.currentPage.set(0);
        this.loadResponses();
      });
  }

  // ════════════════════════════════════════════════════════════
  // 🛠️ HELPER METHOD POUR VALIDATION TYPE-SAFE - CORRIGÉ
  // ════════════════════════════════════════════════════════════
  private getValidationValue(): 'valid' | 'invalid' | 'pending' | undefined {
    const value = this.validationFilter.value;

    // ✅ CORRECTION : Vérifier d'abord si c'est une string vide
    if (value === '' || value === null || value === undefined) {
      return undefined;
    }

    // À ce stade, TypeScript sait que value est 'valid' | 'invalid' | 'pending'
    return value;
  }

  // ════════════════════════════════════════════════════════════
  // 📡 CHARGEMENT DES DONNÉES
  // ════════════════════════════════════════════════════════════
  private async loadInitialData(): Promise<void> {
    console.log('📊 Loading initial data...');
    this.isLoading.set(true);

    try {
      // Charger la liste des sondages pour le filtre
      const surveysResponse = await this.surveysService.getAllSurveys({
        page: 1,
        limit: 100
      }).toPromise();

      if (surveysResponse?.data) {
        // Filtrer les sondages avec des réponses
        const surveysWithResponses = surveysResponse.data.filter(
          survey => survey.current_participants > 0
        );
        this.surveys.set(surveysWithResponses);
        console.log(`✅ ${surveysWithResponses.length} surveys with responses loaded`);
      }

      // Charger les réponses
      await this.loadResponses();

    } catch (error) {
      console.error('❌ Erreur chargement initial:', error);
      this.showNotification('Erreur lors du chargement', 'error');
    } finally {
      this.isLoading.set(false);
    }
  }

  async loadResponses(): Promise<void> {
    console.log('🔄 Loading responses...');
    this.isLoading.set(true);

    try {
      const params = {
        page: this.currentPage() + 1, // Backend base 1
        limit: this.pageSize(),
        sort: this.sortActive(),
        order: this.sortDirection(),
        survey_ids: this.surveyFilter.value?.length ? this.surveyFilter.value : undefined,
        status: this.statusFilter.value || undefined,
        validation: this.getValidationValue(), // ✅ Utilise la méthode helper type-safe
        search: this.searchControl.value || undefined,
        include_user: true,
        include_survey: true
      };

      console.log('📤 Request params:', params);

      const response = await this.surveysService.getAllResponses(params).toPromise();

      if (response) {
        console.log('✅ Responses loaded:', {
          count: response.data?.length,
          total: response.pagination?.total,
          stats: response.stats
        });

        this.responses.set(response.data || []);
        this.totalResponses.set(response.pagination?.total || 0);
        this.updateStats(response.stats || {});
      }

    } catch (error) {
      console.error('❌ Erreur chargement réponses:', error);
      this.showNotification('Erreur lors du chargement', 'error');
    } finally {
      this.isLoading.set(false);
    }
  }

  private updateStats(apiStats: any): void {
    this.stats.set({
      total: apiStats.total || 0,
      completed: apiStats.completed || 0,
      avgQuality: apiStats.avgQuality || 0,
      pendingValidation: apiStats.pendingValidation || 0
    });

    console.log('📊 Stats updated:', this.stats());
  }

  // ════════════════════════════════════════════════════════════
  // 🎛️ HANDLERS
  // ════════════════════════════════════════════════════════════
  onPageChange(event: PageEvent): void {
    console.log('📄 Page changed:', event);
    this.currentPage.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadResponses();
  }

  onSortChange(sort: Sort): void {
    console.log('🔀 Sort changed:', sort);
    this.sortActive.set(sort.active);
    this.sortDirection.set(sort.direction as 'asc' | 'desc' || 'desc');
    this.loadResponses();
  }

  resetFilters(): void {
    console.log('🔄 Resetting filters...');
    this.surveyFilter.setValue([]);
    this.statusFilter.setValue('');
    this.validationFilter.setValue('');
    this.searchControl.setValue('');
    // Le rechargement se fait automatiquement via valueChanges
  }

  // ════════════════════════════════════════════════════════════
  // 👁️ ACTIONS INDIVIDUELLES
  // ════════════════════════════════════════════════════════════
  async viewDetails(response: UserSurvey): Promise<void> {
    console.log('👁️ View details for response:', response.id);

    try {
      const { ResponseDetailDialogComponent } = await import(
        '../response-detail-dialog/response-detail-dialog.component'
        );

      const dialogRef = this.dialog.open(ResponseDetailDialogComponent, {
        width: '900px',
        maxWidth: '95vw',
        maxHeight: '90vh',
        data: {
          response: response,
          surveyDefinition: response.survey?.definition
        }
      });

      dialogRef.afterClosed().subscribe(result => {
        if (result?.action === 'validate') {
          this.validateResponse(response);
        } else if (result?.action === 'invalidate') {
          this.invalidateResponse(response);
        }
      });
    } catch (error) {
      console.error('❌ Erreur ouverture dialog:', error);
      this.showNotification('Erreur lors de l\'ouverture', 'error');
    }
  }

  async validateResponse(response: UserSurvey): Promise<void> {
    console.log('✅ Validating response:', response.id);

    try {
      await this.surveysService.validateSurveyResponse(
        response.survey_id,
        response.id,
        true
      ).toPromise();

      response.is_valid = true;
      this.showNotification('Réponse validée', 'success');

      // Recharger pour mettre à jour les stats
      this.loadResponses();
    } catch (error) {
      console.error('❌ Erreur validation:', error);
      this.showNotification('Erreur lors de la validation', 'error');
    }
  }

  async invalidateResponse(response: UserSurvey): Promise<void> {
    console.log('❌ Invalidating response:', response.id);

    try {
      await this.surveysService.validateSurveyResponse(
        response.survey_id,
        response.id,
        false
      ).toPromise();

      response.is_valid = false;
      this.showNotification('Réponse invalidée', 'success');

      // Recharger pour mettre à jour les stats
      this.loadResponses();
    } catch (error) {
      console.error('❌ Erreur invalidation:', error);
      this.showNotification('Erreur lors de l\'invalidation', 'error');
    }
  }

  // ════════════════════════════════════════════════════════════
  // 📦 SÉLECTION MULTIPLE
  // ════════════════════════════════════════════════════════════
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
    console.log('📦 Selection toggled:', this.selection.selected.length, 'items');
  }

  async validateSelected(): Promise<void> {
    const selected = this.selection.selected;
    if (selected.length === 0) return;

    if (!confirm(`Valider ${selected.length} réponse(s) ?`)) return;

    console.log('✅ Validating', selected.length, 'responses...');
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

      this.selection.clear();
      this.showNotification(`${selected.length} réponses validées`, 'success');
      this.loadResponses();

    } catch (error) {
      console.error('❌ Erreur validation en masse:', error);
      this.showNotification('Erreur lors de la validation', 'error');
    } finally {
      this.isLoading.set(false);
    }
  }

  async invalidateSelected(): Promise<void> {
    const selected = this.selection.selected;
    if (selected.length === 0) return;

    if (!confirm(`Invalider ${selected.length} réponse(s) ?`)) return;

    console.log('❌ Invalidating', selected.length, 'responses...');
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

      this.selection.clear();
      this.showNotification(`${selected.length} réponses invalidées`, 'success');
      this.loadResponses();

    } catch (error) {
      console.error('❌ Erreur invalidation en masse:', error);
      this.showNotification('Erreur lors de l\'invalidation', 'error');
    } finally {
      this.isLoading.set(false);
    }
  }

  // ════════════════════════════════════════════════════════════
  // 📥 EXPORT
  // ════════════════════════════════════════════════════════════
  exportSelected(): void {
    const selected = this.selection.selected;
    if (selected.length === 0) {
      this.showNotification('Aucune réponse sélectionnée', 'warning');
      return;
    }

    console.log('📥 Exporting', selected.length, 'responses...');

    const data = JSON.stringify(selected, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `responses_${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);

    this.showNotification('Export réussi', 'success');
  }

  async exportAll(): Promise<void> {
    if (this.totalResponses() === 0) {
      this.showNotification('Aucune donnée à exporter', 'warning');
      return;
    }

    console.log('📥 Exporting all', this.totalResponses(), 'responses...');
    this.isLoading.set(true);

    try {
      // Charger TOUTES les réponses pour l'export
      const params = {
        page: 1,
        limit: this.totalResponses(), // Tout
        survey_ids: this.surveyFilter.value?.length ? this.surveyFilter.value : undefined,
        status: this.statusFilter.value || undefined,
        validation: this.getValidationValue(), // ✅ Utilise la méthode helper type-safe
        search: this.searchControl.value || undefined,
        include_user: true,
        include_survey: true
      };

      console.log('📤 Export params:', params);

      const response = await this.surveysService.getAllResponses(params).toPromise();

      if (response?.data) {
        const data = JSON.stringify(response.data, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `all_responses_${Date.now()}.json`;
        link.click();
        URL.revokeObjectURL(url);

        console.log('✅ Export completed:', response.data.length, 'responses');
        this.showNotification('Export global réussi', 'success');
      }

    } catch (error) {
      console.error('❌ Erreur export:', error);
      this.showNotification('Erreur lors de l\'export', 'error');
    } finally {
      this.isLoading.set(false);
    }
  }

  // ════════════════════════════════════════════════════════════
  // 🎨 HELPERS D'AFFICHAGE
  // ════════════════════════════════════════════════════════════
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

  formatDate(date: string | Date): string {
    if (!date) return '-';
    try {
      return new Date(date).toLocaleString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '-';
    }
  }

  getUserDisplay(response: UserSurvey): string {
    if (response.user) {
      const user = response.user as any;
      return `${user.firstname || ''} ${user.lastname || ''}`.trim() || `User #${response.user_id}`;
    }
    return `User #${response.user_id}`;
  }

  getSurveyTitle(response: UserSurvey): string {
    if (response.survey) {
      return response.survey.title;
    }
    return `Survey #${response.survey_id}`;
  }

  private showNotification(
    message: string,
    type: 'success' | 'error' | 'info' | 'warning' = 'info'
  ): void {
    const panelClass = type === 'warning' ? 'warn' : type;
    this.snackBar.open(message, 'Fermer', {
      duration: 4000,
      panelClass: [`snack-${panelClass}`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }
}
