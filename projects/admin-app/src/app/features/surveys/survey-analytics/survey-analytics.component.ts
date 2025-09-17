// ================================================================
// SURVEY ANALYTICS COMPONENT - AFRIK SURVEY V2
// Analytics détaillées et comparaisons multi-sondages
// ================================================================
// Fichier: survey-analytics.component.ts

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
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTableModule } from '@angular/material/table';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { Subject, takeUntil, debounceTime } from 'rxjs';
import { Chart, ChartConfiguration, registerables } from 'chart.js';

// Import du service
import {
  SurveysService,
  Survey,
  SurveyAnalytics
} from 'shared-services';

Chart.register(...registerables);

interface ComparisonData {
  surveyId: number;
  title: string;
  metrics: {
    completionRate: number;
    avgQuality: number;
    avgDuration: number;
    totalResponses: number;
  };
  demographics: any;
  temporal: any;
}

@Component({
  selector: 'app-survey-analytics',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatTabsModule,
    MatTableModule,
    MatProgressBarModule,
    MatChipsModule,
    MatTooltipModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatFormFieldModule,
    MatInputModule,
    MatExpansionModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatMenuModule,
    MatDividerModule,
    MatCheckboxModule
  ],
  templateUrl: './survey-analytics.component.html',
  styleUrls: ['./survey-analytics.component.scss']
})
export class SurveyAnalyticsComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private surveysService = inject(SurveysService);
  private snackBar = inject(MatSnackBar);
  private destroy$ = new Subject<void>();

  // État
  surveys = signal<Survey[]>([]);
  selectedSurvey = signal<Survey | null>(null);
  comparisonSurveys = signal<Survey[]>([]);
  analytics = signal<SurveyAnalytics | null>(null);
  comparisonData = signal<ComparisonData[]>([]);
  isLoading = signal(false);
  activeTab = signal(0);

  // Charts
  private completionChart: Chart | null = null;
  private demographicChart: Chart | null = null;
  private temporalChart: Chart | null = null;
  private deviceChart: Chart | null = null;
  private comparisonChart: Chart | null = null;

  // Formulaires
  filterForm: FormGroup = this.fb.group({
    surveyId: [null],
    dateFrom: [null],
    dateTo: [null],
    includeDemographics: [true],
    includeQualityMetrics: [true],
    includeTemporalData: [true],
    includeDeviceData: [true]
  });

  comparisonForm: FormGroup = this.fb.group({
    surveyIds: [[]],
    metric: ['completionRate']
  });

  // Métriques pour comparaison
  comparisonMetrics = [
    { value: 'completionRate', label: 'Taux de complétion' },
    { value: 'avgQuality', label: 'Score de qualité' },
    { value: 'avgDuration', label: 'Durée moyenne' },
    { value: 'totalResponses', label: 'Total réponses' }
  ];

  // Computed
  hasSelectedSurvey = computed(() => this.selectedSurvey() !== null);
  hasAnalytics = computed(() => this.analytics() !== null);
  hasComparison = computed(() => this.comparisonData().length > 0);

  constructor() {
    // Écouter les changements de sondage sélectionné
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

    // Écouter les changements des autres filtres
    this.filterForm.get('dateFrom')?.valueChanges
      .pipe(
        debounceTime(500),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        if (this.selectedSurvey()) {
          this.loadAnalytics(this.selectedSurvey()!.id);
        }
      });

    this.filterForm.get('dateTo')?.valueChanges
      .pipe(
        debounceTime(500),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        if (this.selectedSurvey()) {
          this.loadAnalytics(this.selectedSurvey()!.id);
        }
      });

    // Écouter les changements de comparaison
    this.comparisonForm.valueChanges
      .pipe(
        debounceTime(500),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        this.loadComparisonData();
      });
  }

  ngOnInit(): void {
    this.loadSurveys();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();

    // Détruire les charts
    this.completionChart?.destroy();
    this.demographicChart?.destroy();
    this.temporalChart?.destroy();
    this.deviceChart?.destroy();
    this.comparisonChart?.destroy();
  }

  // ================================================================
  // CHARGEMENT DES DONNÉES
  // ================================================================

  private async loadSurveys(): Promise<void> {
    this.isLoading.set(true);

    try {
      const response = await this.surveysService.getAllSurveys({
        page: 1,
        limit: 100
      }).toPromise();

      console.log('Sondages chargés:', response); // Debug

      if (response?.data) {
        // Filtrer les sondages avec des réponses
        const surveysWithResponses = response.data.filter(s =>
          s.current_participants > 0
        );
        console.log('Sondages avec réponses:', surveysWithResponses); // Debug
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
    console.log('Chargement analytics pour sondage ID:', surveyId); // Debug
    this.isLoading.set(true);

    try {
      const filters = this.filterForm.value;
      const analytics = await this.surveysService.getSurveyAnalytics(
        surveyId,
        {
          date_from: filters.dateFrom?.toISOString(),
          date_to: filters.dateTo?.toISOString(),
          include_demographics: filters.includeDemographics,
          include_quality_metrics: filters.includeQualityMetrics,
          include_temporal_data: filters.includeTemporalData,
          include_device_data: filters.includeDeviceData
        }
      ).toPromise();

      console.log('Analytics reçues:', analytics); // Debug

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

  private async loadComparisonData(): Promise<void> {
    const surveyIds = this.comparisonForm.get('surveyIds')?.value || [];

    if (surveyIds.length === 0) {
      this.comparisonData.set([]);
      return;
    }

    this.isLoading.set(true);

    try {
      const promises = surveyIds.map((id: number) =>
        this.surveysService.getSurveyAnalytics(id).toPromise()
      );

      const results = await Promise.all(promises);

      const compData: ComparisonData[] = results.map((analytics, index) => {
        const survey = this.surveys().find(s => s.id === surveyIds[index]);

        return {
          surveyId: surveyIds[index],
          title: survey?.title || `Sondage #${surveyIds[index]}`,
          metrics: {
            completionRate: analytics?.overview.completion_rate || 0,
            avgQuality: analytics?.quality_metrics.avg_quality_score || 0,
            avgDuration: analytics?.overview.avg_completion_time || 0,
            totalResponses: analytics?.overview.total_completed || 0
          },
          demographics: analytics?.demographics,
          temporal: analytics?.temporal_data
        };
      });

      this.comparisonData.set(compData);
      this.updateComparisonChart();

    } catch (error) {
      console.error('Erreur chargement comparaison:', error);
      this.showNotification('Erreur lors du chargement de la comparaison', 'error');
    } finally {
      this.isLoading.set(false);
    }
  }

  // ================================================================
  // GRAPHIQUES
  // ================================================================

  private updateCharts(): void {
    setTimeout(() => {
      this.createCompletionChart();
      this.createDemographicChart();
      this.createTemporalChart();
      this.createDeviceChart();
    }, 100);
  }

  private createCompletionChart(): void {
    const canvas = document.getElementById('completionChart') as HTMLCanvasElement;
    if (!canvas) return;

    const analytics = this.analytics();
    if (!analytics) return;

    // Détruire le chart existant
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

    const config: ChartConfiguration = {
      type: 'funnel' as any, // ou 'bar' si funnel n'est pas disponible
      data: data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const value = context.raw as number;
                const percentage = analytics.overview.total_views > 0
                  ? ((value / analytics.overview.total_views) * 100).toFixed(1)
                  : 0;
                return `${context.label}: ${value} (${percentage}%)`;
              }
            }
          }
        }
      }
    };

    // Utiliser bar chart si funnel n'est pas disponible
    config.type = 'bar';

    this.completionChart = new Chart(canvas, config);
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
          legend: {
            position: 'bottom'
          }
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
          legend: {
            position: 'top'
          }
        },
        scales: {
          y: {
            beginAtZero: true
          }
        }
      }
    });
  }

  private createDeviceChart(): void {
    const canvas = document.getElementById('deviceChart') as HTMLCanvasElement;
    if (!canvas) return;

    const analytics = this.analytics();
    if (!analytics?.devices_and_browsers) return;

    this.deviceChart?.destroy();

    const data = {
      labels: analytics.devices_and_browsers.device_types.map(d => d.type),
      datasets: [{
        label: 'Appareils',
        data: analytics.devices_and_browsers.device_types.map(d => d.count),
        backgroundColor: ['#ff6b35', '#ff8c42', '#ffa652'],
        borderWidth: 0
      }]
    };

    this.deviceChart = new Chart(canvas, {
      type: 'pie',
      data: data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom'
          }
        }
      }
    });
  }

  private updateComparisonChart(): void {
    setTimeout(() => {
      this.createComparisonChart();
    }, 100);
  }

  private createComparisonChart(): void {
    const canvas = document.getElementById('comparisonChart') as HTMLCanvasElement;
    if (!canvas) return;

    const compData = this.comparisonData();
    if (compData.length === 0) return;

    this.comparisonChart?.destroy();

    const metric = this.comparisonForm.get('metric')?.value || 'completionRate';
    const metricLabel = this.comparisonMetrics.find(m => m.value === metric)?.label || metric;

    const data = {
      labels: compData.map(d => d.title),
      datasets: [{
        label: metricLabel,
        data: compData.map(d => d.metrics[metric as keyof typeof d.metrics]),
        backgroundColor: [
          '#667eea',
          '#48bb78',
          '#f6ad55',
          '#fc8181',
          '#9f7aea'
        ].slice(0, compData.length),
        borderWidth: 0
      }]
    };

    this.comparisonChart = new Chart(canvas, {
      type: 'bar',
      data: data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: true
          }
        }
      }
    });
  }

  // ================================================================
  // ACTIONS
  // ================================================================

  exportAnalytics(format: 'pdf' | 'excel' | 'json' = 'json'): void {
    const data = {
      survey: this.selectedSurvey(),
      analytics: this.analytics(),
      comparison: this.hasComparison() ? this.comparisonData() : null,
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

  // ================================================================
  // HELPERS
  // ================================================================

  getMetricValue(data: ComparisonData, metric: string): number {
    return data.metrics[metric as keyof typeof data.metrics] || 0;
  }

  formatMetricValue(value: number, metric: string): string {
    switch (metric) {
      case 'completionRate':
      case 'avgQuality':
        return `${value.toFixed(1)}%`;
      case 'avgDuration':
        return `${value.toFixed(1)} min`;
      case 'totalResponses':
        return value.toString();
      default:
        return value.toString();
    }
  }

  getQualityColor(score: number): string {
    if (score >= 80) return 'primary';
    if (score >= 60) return 'accent';
    if (score >= 40) return 'warn';
    return 'error';
  }

  private showNotification(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 4000,
      panelClass: [`snack-${type}`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }
}
