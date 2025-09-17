// ================================================================
// SURVEY DASHBOARD COMPONENT - AFRIK SURVEY V2
// Dashboard complet avec analytics temps réel et sélecteur de période
// ================================================================

import { Component, OnInit, OnDestroy, inject, signal, computed, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Subject, takeUntil, interval, combineLatest, startWith, switchMap } from 'rxjs';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chips';
import { MatBadgeModule } from '@angular/material/badge';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

// Chart.js
import { Chart, registerables } from 'chart.js';

// Services & Models
import {
  SurveysService,
  Survey,
  SurveyStats,
  SurveyAnalytics,
  UserSurvey
} from 'shared-services';

Chart.register(...registerables);

// Interfaces locales
interface DashboardMetrics {
  totalSurveys: number;
  activeSurveys: number;
  totalResponses: number;
  todayResponses: number;
  completionRate: number;
  avgResponseTime: number;
  totalPointsDistributed: number;
  pendingValidation: number;
}

interface PeriodOption {
  value: string;
  label: string;
  days: number;
}

@Component({
  selector: 'app-survey-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTabsModule,
    MatSelectModule,
    MatTooltipModule,
    MatMenuModule,
    MatDividerModule,
    MatChipsModule,
    MatBadgeModule,
    MatProgressSpinnerModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatFormFieldModule,
    MatInputModule
  ],
  templateUrl: './survey-dashboard.component.html',
  styleUrls: ['./survey-dashboard.component.scss']
})
export class SurveyDashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private surveysService = inject(SurveysService);

  // ViewChild pour les canvas des graphiques
  @ViewChild('responseChart') responseChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('categoryChart') categoryChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('completionChart') completionChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('deviceChart') deviceChartRef!: ElementRef<HTMLCanvasElement>;

  // Charts
  private responseChart: Chart | null = null;
  private categoryChart: Chart | null = null;
  private completionChart: Chart | null = null;
  private deviceChart: Chart | null = null;

  // ================================================================
  // SIGNALS & STATE
  // ================================================================

  isLoading = signal(true);
  stats = signal<SurveyStats | null>(null);
  metrics = signal<DashboardMetrics>({
    totalSurveys: 0,
    activeSurveys: 0,
    totalResponses: 0,
    todayResponses: 0,
    completionRate: 0,
    avgResponseTime: 0,
    totalPointsDistributed: 0,
    pendingValidation: 0
  });

  recentSurveys = signal<Survey[]>([]);
  topPerformers = signal<Survey[]>([]);
  needingAttention = signal<Survey[]>([]);
  recentResponses = signal<UserSurvey[]>([]);

  // ================================================================
  // PÉRIODE ET FILTRES
  // ================================================================

  periodControl = new FormControl('7d');
  customDateRange = {
    start: new FormControl<Date | null>(null),
    end: new FormControl<Date | null>(null)
  };

  periodOptions: PeriodOption[] = [
    { value: 'today', label: "Aujourd'hui", days: 1 },
    { value: '7d', label: '7 derniers jours', days: 7 },
    { value: '30d', label: '30 derniers jours', days: 30 },
    { value: '90d', label: '3 mois', days: 90 },
    { value: '1y', label: '1 an', days: 365 },
    { value: 'custom', label: 'Personnalisé', days: 0 }
  ];

  selectedPeriod = computed(() => {
    const value = this.periodControl.value;
    return this.periodOptions.find(p => p.value === value);
  });

  dateRange = computed(() => {
    const period = this.selectedPeriod();
    if (!period) return { start: new Date(), end: new Date() };

    if (period.value === 'custom') {
      return {
        start: this.customDateRange.start.value || new Date(),
        end: this.customDateRange.end.value || new Date()
      };
    }

    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - period.days);

    return { start, end };
  });

  // ================================================================
  // COMPUTED METRICS
  // ================================================================

  growthPercentage = computed(() => {
    const stats = this.stats();
    if (!stats) return 0;
    const total = stats.total_surveys || 0;
    const recent = stats.recent_activity?.surveys_created_month || 0;
    return total > 0 ? Math.round((recent / total) * 100) : 0;
  });

  activePercentage = computed(() => {
    const stats = this.stats();
    if (!stats) return 0;
    return stats.total_surveys > 0
      ? Math.round((stats.active_surveys / stats.total_surveys) * 100)
      : 0;
  });

  estimatedBudget = computed(() => {
    const stats = this.stats();
    if (!stats) return 0;
    // Estimation: active surveys × avg participants × avg points
    return stats.active_surveys * 500 * 75; // Valeurs moyennes
  });

  // ================================================================
  // LIFECYCLE
  // ================================================================

  ngOnInit(): void {
    this.setupPeriodListener();
    this.loadDashboardData();
    this.setupAutoRefresh();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.destroyCharts();
  }

  // ================================================================
  // DATA LOADING
  // ================================================================

  private setupPeriodListener(): void {
    this.periodControl.valueChanges
      .pipe(
        startWith(this.periodControl.value),
        takeUntil(this.destroy$)
      )
      .subscribe(value => {
        if (value !== 'custom') {
          this.loadDashboardData();
        }
      });

    // Écouter les changements de dates personnalisées
    combineLatest([
      this.customDateRange.start.valueChanges,
      this.customDateRange.end.valueChanges
    ]).pipe(
      takeUntil(this.destroy$)
    ).subscribe(([start, end]) => {
      if (this.periodControl.value === 'custom' && start && end) {
        this.loadDashboardData();
      }
    });
  }

  private loadDashboardData(): void {
    this.isLoading.set(true);

    // Charger les stats générales
    this.surveysService.getSurveyStats()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (stats) => {
          this.stats.set(stats);
          this.updateMetrics(stats);
          this.updateCharts();
        },
        error: (error) => {
          console.error('Erreur chargement stats:', error);
        }
      });

    // Charger les sondages récents
    const dateRange = this.dateRange();
    this.surveysService.getAllSurveys({
      page: 1,
      limit: 5,
      sort: 'created_at',
      order: 'desc',
      date_from: dateRange.start.toISOString(),
      date_to: dateRange.end.toISOString()
    }).pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.recentSurveys.set(response.data);
          this.identifyTopPerformers(response.data);
          this.identifyNeedingAttention(response.data);
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Erreur chargement sondages:', error);
          this.isLoading.set(false);
        }
      });
  }

  private updateMetrics(stats: SurveyStats): void {
    this.metrics.set({
      totalSurveys: stats.total_surveys || 0,
      activeSurveys: stats.active_surveys || 0,
      totalResponses: stats.total_responses || 0,
      todayResponses: stats.recent_activity?.responses_today || 0,
      completionRate: stats.avg_completion_rate || 0,
      avgResponseTime: 8.5, // Minutes - à calculer depuis analytics
      totalPointsDistributed: this.calculateTotalPoints(stats),
      pendingValidation: 0 // À implémenter
    });
  }

  private calculateTotalPoints(stats: SurveyStats): number {
    // Estimation basée sur les réponses et points moyens
    return (stats.total_responses || 0) * 75;
  }

  // ================================================================
  // IDENTIFICATION DES SONDAGES
  // ================================================================

  private identifyTopPerformers(surveys: Survey[]): void {
    const performers = [...surveys]
      .filter(s => s.status === 'active')
      .sort((a, b) => b.completion_rate - a.completion_rate)
      .slice(0, 3);
    this.topPerformers.set(performers);
  }

  private identifyNeedingAttention(surveys: Survey[]): void {
    const attention = surveys.filter(s => {
      // Critères pour "nécessite attention"
      const lowCompletion = s.completion_rate < 0.3;
      const fewParticipants = s.current_participants < 10 && s.status === 'active';
      const expiringSoon = this.isExpiringSoon(s.expires_at);

      return lowCompletion || fewParticipants || expiringSoon;
    });
    this.needingAttention.set(attention);
  }

  private isExpiringSoon(expiresAt?: string): boolean {
    if (!expiresAt) return false;
    const expiry = new Date(expiresAt);
    const now = new Date();
    const daysUntil = Math.floor((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntil <= 3 && daysUntil >= 0;
  }

  // ================================================================
  // CHARTS
  // ================================================================

  private updateCharts(): void {
    // Attendre que les ViewChild soient disponibles
    setTimeout(() => {
      this.createResponseChart();
      this.createCategoryChart();
      this.createCompletionChart();
      this.createDeviceChart();
    }, 100);
  }

  private createResponseChart(): void {
    if (!this.responseChartRef?.nativeElement) return;

    if (this.responseChart) {
      this.responseChart.destroy();
    }

    const ctx = this.responseChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    // Données simulées pour la période sélectionnée
    const period = this.selectedPeriod();
    const days = period?.days || 7;
    const labels = this.generateDateLabels(days);

    this.responseChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Réponses',
          data: this.generateRandomData(days, 50, 200),
          borderColor: '#f97316',
          backgroundColor: 'rgba(249, 115, 22, 0.1)',
          tension: 0.4,
          fill: true
        }, {
          label: 'Nouveaux sondages',
          data: this.generateRandomData(days, 5, 20),
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          tension: 0.4,
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
          },
          tooltip: {
            mode: 'index',
            intersect: false,
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            }
          },
          x: {
            grid: {
              display: false
            }
          }
        }
      }
    });
  }

  private createCategoryChart(): void {
    if (!this.categoryChartRef?.nativeElement) return;

    if (this.categoryChart) {
      this.categoryChart.destroy();
    }

    const ctx = this.categoryChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    const stats = this.stats();
    const categories = stats?.by_category || [];

    this.categoryChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: categories.map(c => this.getCategoryLabel(c.category)),
        datasets: [{
          data: categories.map(c => c.count),
          backgroundColor: [
            '#f97316',
            '#10b981',
            '#3b82f6',
            '#f59e0b',
            '#8b5cf6',
            '#ef4444'
          ],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: {
              padding: 15,
              usePointStyle: true
            }
          }
        }
      }
    });
  }

  private createCompletionChart(): void {
    if (!this.completionChartRef?.nativeElement) return;

    if (this.completionChart) {
      this.completionChart.destroy();
    }

    const ctx = this.completionChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    this.completionChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['0-25%', '25-50%', '50-75%', '75-100%'],
        datasets: [{
          label: 'Taux de complétion',
          data: [15, 25, 35, 45],
          backgroundColor: [
            'rgba(239, 68, 68, 0.8)',
            'rgba(245, 158, 11, 0.8)',
            'rgba(59, 130, 246, 0.8)',
            'rgba(16, 185, 129, 0.8)'
          ]
        }]
      },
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
            beginAtZero: true,
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            }
          },
          x: {
            grid: {
              display: false
            }
          }
        }
      }
    });
  }

  private createDeviceChart(): void {
    if (!this.deviceChartRef?.nativeElement) return;

    if (this.deviceChart) {
      this.deviceChart.destroy();
    }

    const ctx = this.deviceChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    this.deviceChart = new Chart(ctx, {
      type: 'pie',
      data: {
        labels: ['Mobile', 'Desktop', 'Tablet'],
        datasets: [{
          data: [65, 30, 5],
          backgroundColor: [
            '#f97316',
            '#3b82f6',
            '#10b981'
          ]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 15,
              usePointStyle: true
            }
          }
        }
      }
    });
  }

  private destroyCharts(): void {
    this.responseChart?.destroy();
    this.categoryChart?.destroy();
    this.completionChart?.destroy();
    this.deviceChart?.destroy();
  }

  // ================================================================
  // HELPERS
  // ================================================================

  private generateDateLabels(days: number): string[] {
    const labels = [];
    const today = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(today.getDate() - i);
      labels.push(date.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short'
      }));
    }

    return labels;
  }

  private generateRandomData(count: number, min: number, max: number): number[] {
    return Array.from({ length: count }, () =>
      Math.floor(Math.random() * (max - min + 1)) + min
    );
  }

  private setupAutoRefresh(): void {
    // Rafraîchir toutes les 5 minutes
    interval(5 * 60 * 1000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.loadDashboardData());
  }

  getCategoryLabel(category: string): string {
    const labels: { [key: string]: string } = {
      'marketing': 'Marketing',
      'satisfaction': 'Satisfaction',
      'product': 'Produit',
      'market_research': 'Étude de marché',
      'hr': 'Ressources Humaines',
      'other': 'Autre'
    };
    return labels[category] || category;
  }

  getStatusBadge(status: string): any {
    return this.surveysService.getStatusBadge(status);
  }

  formatDuration(minutes?: number): string {
    return this.surveysService.formatDuration(minutes);
  }

  formatCompletionRate(rate: number): string {
    return this.surveysService.formatCompletionRate(rate);
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XOF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  }

  // ================================================================
  // ACTIONS
  // ================================================================

  refreshData(): void {
    this.loadDashboardData();
  }

  exportDashboard(): void {
    console.log('Export dashboard pour période:', this.dateRange());
    // TODO: Implémenter l'export
  }

  navigateToSurvey(surveyId: number): void {
    // Navigation vers le détail du sondage
    console.log('Navigate to survey:', surveyId);
  }

  createNewSurvey(): void {
    // Navigation vers création
    console.log('Create new survey');
  }
}
