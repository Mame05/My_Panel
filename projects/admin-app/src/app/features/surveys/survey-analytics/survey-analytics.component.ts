// ================================================================
// SURVEY ANALYTICS COMPONENT - VERSION COMPLÈTE
// Avec Export Croisé intégré
// ================================================================
// Fichier: survey-analytics.component.ts

import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed,
  effect,
  ViewChild,
  ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  FormArray
} from '@angular/forms';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
// ... autres imports Material ...

import { Subject, takeUntil, debounceTime, firstValueFrom } from 'rxjs';
import { Chart, ChartConfiguration, registerables } from 'chart.js';

// Services
import { SurveysService, Survey, SurveyAnalytics } from 'shared-services';
import {
  CrossExportService,
  CrossExportAnalysis,
  CrossExportPreview,
  CrossExportResult,
  CommonQuestion,
  CrossExportDto
} from 'shared-services';
import {MatIcon} from '@angular/material/icon';
import {MatSnackBar} from '@angular/material/snack-bar';
import {MatCard, MatCardContent, MatCardHeader, MatCardSubtitle, MatCardTitle} from '@angular/material/card';
import {MatTab, MatTabGroup, MatTabLabel} from '@angular/material/tabs';
import {MatButton} from '@angular/material/button';
import {MatChip, MatChipSet} from '@angular/material/chips';
import {MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle} from '@angular/material/expansion';
import {MatCheckbox} from '@angular/material/checkbox';
import {MatCell, MatColumnDef, MatHeaderCell, MatHeaderRow, MatRow, MatTable} from '@angular/material/table';
import {MatNativeDateModule, MatOptionModule} from '@angular/material/core';
import {MatLabel} from '@angular/material/form-field';
import {MatFormField, MatHint} from '@angular/material/form-field';
import {MatSelect, MatSelectTrigger} from '@angular/material/select';
import {MatMenu, MatMenuItem, MatMenuTrigger} from '@angular/material/menu';
import {MatInput} from '@angular/material/input';
import {MatDatepicker, MatDatepickerInput, MatDatepickerToggle} from '@angular/material/datepicker';
import {MatProgressSpinner} from '@angular/material/progress-spinner';
import {MatProgressBar} from '@angular/material/progress-bar';



Chart.register(...registerables);

@Component({
  selector: 'app-survey-analytics',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatStepperModule,
    MatIcon,
    MatCardContent,
    MatCardSubtitle,
    MatCardHeader,
    MatCard,
    MatTab,
    MatTabGroup,
    MatCardTitle,
    MatButton,
    MatChipSet,
    MatChip,
    MatExpansionPanel,
    MatExpansionPanelHeader,
    MatExpansionPanelTitle,
    MatCheckbox,
    MatHeaderCell,
    MatTable,
    MatColumnDef,
    MatCell,
    MatHeaderRow,
    MatRow,
    MatOptionModule,
    MatLabel,
    MatFormField,
    MatSelect,
    MatSelectTrigger,
    MatMenuTrigger,
    MatMenu,
    MatMenuItem,
    MatInput,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatDatepicker,
    MatTabLabel,
    MatProgressSpinner,
    MatProgressBar,
    MatNativeDateModule,      // ✅ AJOUT IMPORTANT
    MatHint,
    // ... tous les autres imports Material ...
  ],
  templateUrl: './survey-analytics.component.html',
  styleUrls: ['./survey-analytics.component.scss']
})
export class SurveyAnalyticsComponent implements OnInit, OnDestroy {
  // ════════════════════════════════════════════════════════════
  // INJECTIONS
  // ════════════════════════════════════════════════════════════
  private fb = inject(FormBuilder);
  private surveysService = inject(SurveysService);
  private crossExportService = inject(CrossExportService);
  private snackBar = inject(MatSnackBar);
  private destroy$ = new Subject<void>();

  // ════════════════════════════════════════════════════════════
  // RÉFÉRENCES
  // ════════════════════════════════════════════════════════════
  @ViewChild('exportStepper') exportStepper!: MatStepper;

  // ════════════════════════════════════════════════════════════
  // ÉTAT GÉNÉRAL
  // ════════════════════════════════════════════════════════════
  surveys = signal<Survey[]>([]);
  selectedSurvey = signal<Survey | null>(null);
  analytics = signal<SurveyAnalytics | null>(null);
  isLoading = signal(false);
  activeTab = signal(0);

  // ════════════════════════════════════════════════════════════
  // ÉTAT EXPORT CROISÉ
  // ════════════════════════════════════════════════════════════
  commonQuestions = signal<CommonQuestion[]>([]);
  selectedQuestions = signal<CommonQuestion[]>([]);
  availableSegments = signal<any>(null);
  exportAnalysis = signal<CrossExportAnalysis | null>(null);
  exportPreview = signal<CrossExportPreview | null>(null);
  exportResult = signal<CrossExportResult | null>(null);
  isAnalyzing = signal(false);
  isGenerating = signal(false);
  currentStep = signal(0);

  // Colonnes pour la preview
  previewColumns: string[] = [];

  // ════════════════════════════════════════════════════════════
  // CHARTS
  // ════════════════════════════════════════════════════════════
  private completionChart: Chart | null = null;
  private demographicChart: Chart | null = null;
  private temporalChart: Chart | null = null;
  private deviceChart: Chart | null = null;

  // ════════════════════════════════════════════════════════════
  // FORMULAIRES
  // ════════════════════════════════════════════════════════════

  // Formulaire principal analytics
  filterForm: FormGroup = this.fb.group({
    surveyId: [null],
    dateFrom: [null],
    dateTo: [null],
    includeDemographics: [true],
    includeQualityMetrics: [true],
    includeTemporalData: [true],
    includeDeviceData: [true]
  });

// ✅ NOUVEAU CODE
  crossExportForm: FormGroup = this.fb.group({
    surveySelection: this.fb.group({
      surveyIds: [[], [Validators.required, Validators.minLength(2)]]
    }),
    questions: this.fb.array([], Validators.required), // ✅ FormArray au lieu de FormGroup
    segmentation: this.fb.group({
      demographic: this.fb.group({
        by_gender: [false],
        by_age: [false],
        by_location: [false],
        by_profession: [false],
        by_education: [false]
      }),
      behavioral: this.fb.group({
        by_level: [false],
        by_quality: [false],
        by_completion_time: [false]
      }),
      temporal: this.fb.group({
        enabled: [false],
        group_by: ['month'],
        compare_periods: [false]
      })
    }),
    output: this.fb.group({
      format: ['excel', Validators.required],
      analysis: this.fb.group({
        include_pivot_tables: [true],
        include_correlations: [false],
        include_trends: [true]
      }),
      content: this.fb.group({
        include_raw_data: [true],
        include_visualizations: [true]
      })
    })
  });

// ✅ AJOUTER CE GETTER
  get questionsFormArray(): FormArray {
    return this.crossExportForm.get('questions') as FormArray;
  }

// ✅ MODIFIER CE GETTER
  get questionsForm(): FormGroup {
    // Créer un FormGroup virtuel pour le stepControl
    return this.fb.group({
      questions: this.questionsFormArray
    });
  }



  // ════════════════════════════════════════════════════════════
  // GETTERS POUR LES SOUS-FORMULAIRES (SOLUTION AUX ERREURS)
  // ════════════════════════════════════════════════════════════

  get surveySelectionForm(): FormGroup {
    return this.crossExportForm.get('surveySelection') as FormGroup;
  }



  get segmentationForm(): FormGroup {
    return this.crossExportForm.get('segmentation') as FormGroup;
  }

  get outputForm(): FormGroup {
    return this.crossExportForm.get('output') as FormGroup;
  }

  get demographicForm(): FormGroup {
    return this.segmentationForm.get('demographic') as FormGroup;
  }

  get behavioralForm(): FormGroup {
    return this.segmentationForm.get('behavioral') as FormGroup;
  }

  get temporalForm(): FormGroup {
    return this.segmentationForm.get('temporal') as FormGroup;
  }

  get analysisOptionsForm(): FormGroup {
    return this.outputForm.get('analysis') as FormGroup;
  }

  get contentOptionsForm(): FormGroup {
    return this.outputForm.get('content') as FormGroup;
  }



  // ════════════════════════════════════════════════════════════
  // COMPUTED
  // ════════════════════════════════════════════════════════════
  hasSelectedSurvey = computed(() => this.selectedSurvey() !== null);
  hasAnalytics = computed(() => this.analytics() !== null);
  hasExportAnalysis = computed(() => this.exportAnalysis() !== null);

  surveysWithResponses = computed(() =>
    this.surveys().filter(s => s.current_participants > 0)
  );

  canProceedToQuestions = computed(() => {
    const surveyIds = this.crossExportForm.get('surveySelection.surveyIds')?.value;
    return surveyIds && surveyIds.length >= 2;
  });

  canProceedToSegmentation = computed(() => {
    return this.selectedQuestions().length > 0;
  });

  exportStats = computed(() => {
    const analysis = this.exportAnalysis();
    if (!analysis) return null;

    return this.crossExportService.calculateExportStats(analysis);
  });

  // ════════════════════════════════════════════════════════════
  // CONSTRUCTOR & LIFECYCLE
  // ════════════════════════════════════════════════════════════

  constructor() {
    this.setupFormListeners();
    this.setupEffects();
  }

  ngOnInit(): void {
    this.loadSurveys();

    // S'abonner aux changements du service
    this.crossExportService.analysis$
      .pipe(takeUntil(this.destroy$))
      .subscribe(analysis => {
        if (analysis) {
          this.exportAnalysis.set(analysis);
          this.commonQuestions.set(analysis.common_questions);
          this.availableSegments.set(analysis.available_segments);
        }
      });

    this.crossExportService.preview$
      .pipe(takeUntil(this.destroy$))
      .subscribe(preview => {
        if (preview) {
          this.exportPreview.set(preview);
          this.setupPreviewColumns(preview);
        }
      });

    this.crossExportService.result$
      .pipe(takeUntil(this.destroy$))
      .subscribe(result => {
        if (result) {
          this.exportResult.set(result);
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();

    // Détruire les charts
    this.destroyCharts();

    // Réinitialiser le service
    this.crossExportService.resetState();
  }

  // ════════════════════════════════════════════════════════════
  // SETUP & CONFIGURATION
  // ════════════════════════════════════════════════════════════

  private setupFormListeners(): void {
    // Écouter les changements du formulaire principal
    this.filterForm.get('surveyId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(surveyId => {
        if (surveyId) {
          const survey = this.surveys().find(s => s.id === surveyId);
          if (survey) {
            this.selectedSurvey.set(survey);
            this.loadAnalytics(surveyId);
          }
        }
      });

    // Écouter les changements des dates
    ['dateFrom', 'dateTo'].forEach(field => {
      this.filterForm.get(field)?.valueChanges
        .pipe(
          debounceTime(500),
          takeUntil(this.destroy$)
        )
        .subscribe(() => {
          if (this.selectedSurvey()) {
            this.loadAnalytics(this.selectedSurvey()!.id);
          }
        });
    });

    // Écouter les changements de sélection de sondages pour export
    this.crossExportForm.get('surveySelection.surveyIds')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(ids => {
        if (ids && ids.length >= 2) {
          // Activer le bouton d'analyse
          console.log('Sondages sélectionnés:', ids);
        }
      });
  }

  private setupEffects(): void {
    // Effect pour auto-sélectionner les top questions
    effect(() => {
      const questions = this.commonQuestions();
      if (questions.length > 0 && this.selectedQuestions().length === 0) {
        const recommended = this.crossExportService.getRecommendedQuestions(questions, 5);
        this.selectedQuestions.set(recommended);
        this.crossExportForm.get('questions.selectedKeys')?.setValue(
          recommended.map(q => q.key)
        );
      }
    });
  }

  // ════════════════════════════════════════════════════════════
  // CHARGEMENT DES DONNÉES
  // ════════════════════════════════════════════════════════════

  private async loadSurveys(): Promise<void> {
    this.isLoading.set(true);

    try {
      const response = await firstValueFrom(
        this.surveysService.getAllSurveys({
          page: 1,
          limit: 100
        })
      );

      console.log('Sondages chargés:', response);

      if (response?.data) {
        const surveysWithResponses = response.data.filter(s =>
          s.current_participants > 0
        );
        console.log('Sondages avec réponses:', surveysWithResponses);
        this.surveys.set(surveysWithResponses);
      }
    } catch (error) {
      console.error('Erreur chargement des sondages:', error);
      this.showNotification('Erreur lors du chargement des sondages', 'error');
    } finally {
      this.isLoading.set(false);
    }
  }

  private async loadAnalytics(surveyId: number): Promise<void> {
    console.log('Chargement analytics pour sondage ID:', surveyId);
    this.isLoading.set(true);

    try {
      const filters = this.filterForm.value;
      const analytics = await firstValueFrom(
        this.surveysService.getSurveyAnalytics(
          surveyId,
          {
            date_from: filters.dateFrom?.toISOString(),
            date_to: filters.dateTo?.toISOString(),
            include_demographics: filters.includeDemographics,
            include_quality_metrics: filters.includeQualityMetrics,
            include_temporal_data: filters.includeTemporalData,
            include_device_data: filters.includeDeviceData
          }
        )
      );

      console.log('Analytics reçues:', analytics);

      if (analytics) {
        this.analytics.set(analytics);
        this.updateCharts();
      }
    } catch (error) {
      console.error('Erreur chargement analytics:', error);
      this.showNotification('Erreur lors du chargement des analytics', 'error');
    } finally {
      this.isLoading.set(false);
    }
  }

  // ════════════════════════════════════════════════════════════
  // MÉTHODES EXPORT CROISÉ
  // ════════════════════════════════════════════════════════════

  /**
   * Analyser les sondages sélectionnés
   */
  async analyzeSurveys(): Promise<void> {
    const surveyIds = this.crossExportForm.get('surveySelection.surveyIds')?.value;

    if (!surveyIds || surveyIds.length < 2) {
      this.showNotification('Sélectionnez au moins 2 sondages', 'error');
      return;
    }

    this.isAnalyzing.set(true);

    try {
      const analysis = await firstValueFrom(
        this.crossExportService.analyzeSurveys(surveyIds)
      );

      console.log('Analyse complète reçue:', analysis);

      // Afficher les recommandations
      if (analysis.recommended_analyses.length > 0) {
        this.showNotification(
          `${analysis.common_questions.length} questions communes trouvées`,
          'success'
        );
      } else if (analysis.common_questions.length === 0) {
        this.showNotification(
          'Aucune question commune trouvée',
          'warning'
        );
      }

      // Passer à l'étape suivante si des questions sont trouvées
      if (analysis.common_questions.length > 0 && this.exportStepper) {
        setTimeout(() => this.exportStepper.next(), 500);
      }

    } catch (error) {
      console.error('Erreur analyse:', error);
      this.showNotification('Erreur lors de l\'analyse', 'error');
    } finally {
      this.isAnalyzing.set(false);
    }
  }

  /**
   * Basculer la sélection d'une question
   */
  toggleQuestion(question: CommonQuestion, checked: boolean): void {
    const formArray = this.questionsFormArray;

    if (checked) {
      // Ajouter au FormArray
      formArray.push(this.fb.control(question.key));

      // Ajouter au signal
      if (!this.selectedQuestions().find(q => q.key === question.key)) {
        this.selectedQuestions.set([...this.selectedQuestions(), question]);
      }
    } else {
      // Retirer du FormArray
      const index = formArray.controls.findIndex(
        ctrl => ctrl.value === question.key
      );
      if (index >= 0) {
        formArray.removeAt(index);
      }

      // Retirer du signal
      this.selectedQuestions.set(
        this.selectedQuestions().filter(q => q.key !== question.key)
      );
    }
  }


  /**
   * Sélectionner toutes les questions
   */
  selectAllQuestions(): void {
    const formArray = this.questionsFormArray;
    formArray.clear();

    this.commonQuestions().forEach(q => {
      formArray.push(this.fb.control(q.key));
    });

    this.selectedQuestions.set([...this.commonQuestions()]);
  }

  /**
   * Désélectionner toutes les questions
   */
  deselectAllQuestions(): void {
    this.questionsFormArray.clear();
    this.selectedQuestions.set([]);
  }
  /**
   * Vérifier si une question est sélectionnée
   */
  isQuestionSelected(key: string): boolean {
    return this.questionsFormArray.controls.some(
      ctrl => ctrl.value === key
    );
  }

  /**
   * Prévisualiser l'export
   */
  async previewExport(): Promise<void> {
    const dto = this.buildExportDto();

    if (!dto) {
      this.showNotification('Configuration incomplète', 'error');
      return;
    }

    // Valider la configuration
    const validation = this.crossExportService.validateExportConfig(dto);
    if (!validation.valid) {
      this.showNotification(validation.errors[0], 'error');
      return;
    }

    this.isGenerating.set(true);

    try {
      const preview = await firstValueFrom(
        this.crossExportService.previewExport(dto)
      );

      console.log('Preview reçu:', preview);

      // Les données seront automatiquement mises à jour via l'observable
      this.showNotification('Prévisualisation générée', 'success');

    } catch (error) {
      console.error('Erreur preview:', error);
      this.showNotification('Erreur lors de la prévisualisation', 'error');
    } finally {
      this.isGenerating.set(false);
    }
  }

  /**
   * Générer l'export final
   */
  async generateExport(): Promise<void> {
    const dto = this.buildExportDto();

    if (!dto) {
      this.showNotification('Configuration incomplète', 'error');
      return;
    }

    // Valider la configuration
    const validation = this.crossExportService.validateExportConfig(dto);
    if (!validation.valid) {
      this.showNotification(validation.errors.join(', '), 'error');
      return;
    }

    // Estimer le temps de génération
    const analysis = this.exportAnalysis();
    if (analysis) {
      const estimatedTime = this.crossExportService.estimateGenerationTime(
        analysis.total_responses
      );
      this.showNotification(`Génération en cours... (≈ ${estimatedTime})`, 'info');
    }

    this.isGenerating.set(true);

    try {
      const result = await firstValueFrom(
        this.crossExportService.generateExport(dto)
      );

      console.log('Export généré:', result);

      if (result.success) {
        this.showNotification('Export généré avec succès!', 'success');

        // Auto-télécharger si URL disponible
        if (result.download_url) {
          setTimeout(() => this.downloadFile(result.download_url!), 1000);
        }
      } else {
        this.showNotification(result.message || 'Erreur lors de la génération', 'error');
      }

    } catch (error) {
      console.error('Erreur génération:', error);
      this.showNotification('Erreur lors de la génération', 'error');
    } finally {
      this.isGenerating.set(false);
    }
  }

  /**
   * Télécharger le fichier généré
   */
  private async downloadFile(url: string): Promise<void> {
    try {
      const blob = await firstValueFrom(
        this.crossExportService.downloadExport(url)
      );

      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = this.exportResult()?.file_name || `export_${Date.now()}.xlsx`;
      link.click();

      window.URL.revokeObjectURL(downloadUrl);

    } catch (error) {
      console.error('Erreur téléchargement:', error);
      this.showNotification('Erreur lors du téléchargement', 'error');
    }
  }

  /**
   * Construire le DTO pour l'export
   */
  private buildExportDto(): CrossExportDto | null {
    const formValue = this.crossExportForm.value;

    if (!formValue.surveySelection?.surveyIds ||
      !formValue.questions || formValue.questions.length === 0) {
      return null;
    }

    const dto: CrossExportDto = {
      survey_ids: formValue.surveySelection.surveyIds,

      // ✅ CORRECTION : Utiliser les clés du FormArray
      questions: formValue.questions.map((key: string) => {
        const question = this.selectedQuestions().find(q => q.key === key);
        return {
          key: key,
          label: question?.title || key,
          aggregate: 'percent' as const
        };
      }),

      segments: {
        demographic: formValue.segmentation.demographic,
        behavioral: formValue.segmentation.behavioral,
        temporal: formValue.segmentation.temporal.enabled ? {
          group_by: formValue.segmentation.temporal.group_by,
          compare_periods: formValue.segmentation.temporal.compare_periods
        } : undefined
      },

      analysis: formValue.output.analysis,

      output: {
        format: formValue.output.format,
        include_raw_data: formValue.output.content.include_raw_data,
        include_visualizations: formValue.output.content.include_visualizations,
        language: 'fr'
      }
    };

    return dto;
  }

  /**
   * Configurer les colonnes de prévisualisation
   */
  private setupPreviewColumns(preview: CrossExportPreview): void {
    if (preview.data_preview && preview.data_preview.length > 0) {
      const allColumns = Object.keys(preview.data_preview[0]);

      // Filtrer et ordonner les colonnes importantes
      const priorityColumns = [
        'survey_title',
        'question_key',
        'answer_value',
        'gender',
        'age_group',
        'country',
        'completed_at'
      ];

      this.previewColumns = priorityColumns.filter(col =>
        allColumns.includes(col)
      );

      // Ajouter les autres colonnes (max 10 total)
      const remainingColumns = allColumns
        .filter(col => !priorityColumns.includes(col))
        .slice(0, 10 - this.previewColumns.length);

      this.previewColumns = [...this.previewColumns, ...remainingColumns];
    }
  }

  /**
   * Obtenir les segments actifs
   */
  getActiveSegments(): string[] {
    const segments: string[] = [];
    const segmentation = this.crossExportForm.get('segmentation')?.value;

    if (segmentation?.demographic) {
      if (segmentation.demographic.by_gender) segments.push('Genre');
      if (segmentation.demographic.by_age) segments.push('Âge');
      if (segmentation.demographic.by_location) segments.push('Localisation');
      if (segmentation.demographic.by_profession) segments.push('Profession');
      if (segmentation.demographic.by_education) segments.push('Éducation');
    }

    if (segmentation?.behavioral) {
      if (segmentation.behavioral.by_level) segments.push('Niveau');
      if (segmentation.behavioral.by_quality) segments.push('Qualité');
      if (segmentation.behavioral.by_completion_time) segments.push('Durée');
    }

    if (segmentation?.temporal?.enabled) {
      segments.push('Temporel');
    }

    return segments;
  }

  /**
   * Réinitialiser l'export
   */
  resetExport(): void {
    this.crossExportService.resetState();
    this.exportResult.set(null);
    this.exportPreview.set(null);
    this.selectedQuestions.set([]);
    this.commonQuestions.set([]);
    this.crossExportForm.reset({
      surveySelection: { surveyIds: [] },
      output: {
        format: 'excel',
        analysis: {
          include_pivot_tables: true,
          include_trends: true
        },
        content: {
          include_raw_data: true,
          include_visualizations: true
        }
      }
    });

    // Retour à la première étape
    if (this.exportStepper) {
      this.exportStepper.reset();
    }
  }

  /**
   * Fermer la prévisualisation
   */
  closePreview(): void {
    this.exportPreview.set(null);
  }

  // ════════════════════════════════════════════════════════════
  // GRAPHIQUES
  // ════════════════════════════════════════════════════════════

  private updateCharts(): void {
    setTimeout(() => {
      this.createCompletionChart();
      this.createDemographicChart();
      this.createTemporalChart();
      this.createDeviceChart();
    }, 100);
  }

  private destroyCharts(): void {
    this.completionChart?.destroy();
    this.demographicChart?.destroy();
    this.temporalChart?.destroy();
    this.deviceChart?.destroy();
  }

  private createCompletionChart(): void {
    const canvas = document.getElementById('completionChart') as HTMLCanvasElement;
    if (!canvas) return;

    const analytics = this.analytics();
    if (!analytics) return;

    this.completionChart?.destroy();

    const data = {
      labels: ['Vues', 'Démarrés', 'Complétés', 'Abandonnés'],
      datasets: [{
        label: 'Entonnoir de conversion',
        data: [
          analytics.overview.total_views,
          analytics.overview.total_started,
          analytics.overview.total_completed,
          analytics.overview.total_abandoned
        ],
        backgroundColor: [
          '#667eea',
          '#48bb78',
          '#38a169',
          '#f56565'
        ],
        borderWidth: 0
      }]
    };

    this.completionChart = new Chart(canvas, {
      type: 'bar',
      data: data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        }
      }
    });
  }

  private createDemographicChart(): void {
    const canvas = document.getElementById('demographicChart') as HTMLCanvasElement;
    if (!canvas) return;

    const analytics = this.analytics();
    if (!analytics?.demographics) return;

    this.demographicChart?.destroy();

    const data = {
      labels: analytics.demographics.gender.map(g => g.category),
      datasets: [{
        label: 'Répartition par genre',
        data: analytics.demographics.gender.map(g => g.count),
        backgroundColor: ['#667eea', '#f687b3', '#a78bfa'],
        borderWidth: 0
      }]
    };

    this.demographicChart = new Chart(canvas, {
      type: 'doughnut',
      data: data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' }
        }
      }
    });
  }

  private createTemporalChart(): void {
    const canvas = document.getElementById('temporalChart') as HTMLCanvasElement;
    if (!canvas) return;

    const analytics = this.analytics();
    if (!analytics?.temporal_data) return;

    this.temporalChart?.destroy();

    const data = {
      labels: analytics.temporal_data.responses_by_day.map(d => d.date),
      datasets: [
        {
          label: 'Démarrés',
          data: analytics.temporal_data.responses_by_day.map(d => d.started),
          borderColor: '#667eea',
          backgroundColor: 'rgba(102, 126, 234, 0.1)',
          tension: 0.4
        },
        {
          label: 'Complétés',
          data: analytics.temporal_data.responses_by_day.map(d => d.completed),
          borderColor: '#48bb78',
          backgroundColor: 'rgba(72, 187, 120, 0.1)',
          tension: 0.4
        }
      ]
    };

    this.temporalChart = new Chart(canvas, {
      type: 'line',
      data: data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top' }
        },
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  }

  private createDeviceChart(): void {
    // Similaire aux autres...
  }

  // ════════════════════════════════════════════════════════════
  // ACTIONS & HELPERS
  // ════════════════════════════════════════════════════════════

  exportAnalytics(format: 'pdf' | 'excel' | 'json' = 'json'): void {
    const data = {
      survey: this.selectedSurvey(),
      analytics: this.analytics(),
      exportDate: new Date().toISOString()
    };

    if (format === 'json') {
      const blob = new Blob([JSON.stringify(data, null, 2)],
        { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `analytics_${Date.now()}.json`;
      link.click();
      URL.revokeObjectURL(url);
      this.showNotification('Export réussi', 'success');
    } else {
      this.showNotification(`Export ${format.toUpperCase()} à implémenter`, 'info');
    }
  }

  resetFilters(): void {
    this.filterForm.patchValue({
      dateFrom: null,
      dateTo: null,
      includeDemographics: true,
      includeQualityMetrics: true,
      includeTemporalData: true,
      includeDeviceData: true
    });
  }

  getQualityColor(score: number): string {
    if (score >= 80) return 'primary';
    if (score >= 60) return 'accent';
    if (score >= 40) return 'warn';
    return 'error';
  }

  formatColumnName(column: string): string {
    const mapping: Record<string, string> = {
      survey_title: 'Sondage',
      question_key: 'Question',
      answer_value: 'Réponse',
      gender: 'Genre',
      age_group: 'Âge',
      country: 'Pays',
      region: 'Région',
      city: 'Ville',
      profession: 'Profession',
      education: 'Éducation',
      user_level: 'Niveau',
      quality_score: 'Qualité',
      duration_minutes: 'Durée (min)',
      completed_at: 'Date',
      month: 'Mois',
      quarter: 'Trimestre'
    };

    return mapping[column] || column;
  }

  formatCellValue(value: any): string {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
    if (value instanceof Date) return new Date(value).toLocaleDateString('fr-FR');
    if (typeof value === 'number') {
      if (value < 1 && value > 0) return `${(value * 100).toFixed(0)}%`;
      if (value > 1000000) return (value / 1000000).toFixed(1) + 'M';
      if (value > 1000) return (value / 1000).toFixed(1) + 'K';
      return value.toFixed(0);
    }
    if (Array.isArray(value)) return value.join(', ');
    return value.toString();
  }

  formatFileSize(bytes: number | undefined | null): string {
    if (!bytes || bytes === 0) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return Math.round(bytes / 1024) + ' KB';
    return (bytes / 1048576).toFixed(2) + ' MB';
  }

  private showNotification(
    message: string,
    type: 'success' | 'error' | 'info' | 'warning' = 'info'
  ): void {
    this.snackBar.open(message, 'Fermer', {
      duration: type === 'error' ? 6000 : 4000,
      panelClass: [`snack-${type}`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }

  private getAuthToken(): string {
    // À adapter selon votre système d'auth
    return localStorage.getItem('access_token') || '';
  }
}
