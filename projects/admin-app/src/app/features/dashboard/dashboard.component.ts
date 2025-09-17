// ================================================================
// MAIN DASHBOARD COMPONENT - AFRIK SURVEY
// ================================================================
// Fichier: projects/admin-app/src/app/features/dashboard/dashboard.component.ts

import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import {Subject, interval, takeUntil, switchMap, forkJoin, debounceTime, distinctUntilChanged} from 'rxjs';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatTabsModule } from '@angular/material/tabs';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatChipsModule } from '@angular/material/chips';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';

// Chart.js
import { Chart, registerables } from 'chart.js';

// Services
import { DashboardService } from './services/dashboard.service';
import { AuthService } from 'projects/shared-services/src/lib/auth/auth.service';

Chart.register(...registerables);

interface DashboardStats {
  users: {
    total: number;
    active: number;
    new_today: number;
    new_week: number;
    online_now: number;
    by_role: { role: string; count: number }[];
    growth_percentage: number;
  };
  surveys: {
    total: number;
    active: number;
    completed_today: number;
    response_rate: number;
    avg_completion_time: number;
    total_responses: number;
    pending_validation: number;
  };
  financial: {
    total_revenue: number;
    revenue_today: number;
    revenue_month: number;
    pending_payments: number;
    avg_payment: number;
    total_paid: number;
  };
  security: {
    active_sessions: number;
    failed_attempts: number;
    blocked_ips: number;
    fraud_alerts: number;
    critical_events: number;
  };
  performance: {
    avg_response_time: number;
    uptime_percentage: number;
    error_rate: number;
    api_calls_today: number;
  };
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatTabsModule,
    MatGridListModule,
    MatChipsModule,
    MatMenuModule,
    MatProgressBarModule,
    CommonModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private dashboardService = inject(DashboardService);
  private authService = inject(AuthService);
  private fb = inject(FormBuilder);

  lastUpdated: Date | null = null;

  private isInitialLoad = true;

  // État
  isLoading = signal(false);
  autoRefresh = signal(true);
  refreshInterval = 30000; // 30 secondes

  // Données
  stats = signal<DashboardStats>({
    users: {
      total: 0,
      active: 0,
      new_today: 0,
      new_week: 0,
      online_now: 0,
      by_role: [],
      growth_percentage: 0
    },
    surveys: {
      total: 0,
      active: 0,
      completed_today: 0,
      response_rate: 0,
      avg_completion_time: 0,
      total_responses: 0,
      pending_validation: 0
    },
    financial: {
      total_revenue: 0,
      revenue_today: 0,
      revenue_month: 0,
      pending_payments: 0,
      avg_payment: 0,
      total_paid: 0
    },
    security: {
      active_sessions: 0,
      failed_attempts: 0,
      blocked_ips: 0,
      fraud_alerts: 0,
      critical_events: 0
    },
    performance: {
      avg_response_time: 0,
      uptime_percentage: 99.9,
      error_rate: 0,
      api_calls_today: 0
    }
  });

  // Données temps réel
  realtimeData = signal({
    online_users: [] as any[],
    recent_activities: [] as any[],
    active_surveys: [] as any[],
    system_alerts: [] as any[]
  });

  // Filtres
  filterForm!: FormGroup;

  // Graphiques
  charts = {
    userGrowth: null as Chart | null,
    surveyCompletion: null as Chart | null,
    revenueChart: null as Chart | null,
    responseRate: null as Chart | null,
    deviceDistribution: null as Chart | null,
    geoMap: null as Chart | null
  };

  // Computed values
  totalValue = computed(() => {
    const stats = this.stats();
    return stats.financial.total_revenue + stats.financial.pending_payments;
  });

  systemHealth = computed(() => {
    const perf = this.stats().performance;
    if (perf.uptime_percentage >= 99.9 && perf.error_rate < 0.1) return 'excellent';
    if (perf.uptime_percentage >= 99 && perf.error_rate < 1) return 'good';
    if (perf.uptime_percentage >= 95 && perf.error_rate < 5) return 'warning';
    return 'critical';
  });

  ngOnInit(): void {
    this.initializeForm();

    // Charger les données une première fois
    this.loadDashboardData();

    // Setup auto-refresh APRÈS le chargement initial
    setTimeout(() => {
      this.setupAutoRefresh();
    }, 1000);

    // Initialisation différée des graphiques
    setTimeout(() => {
      this.initializeCharts();
    }, 500);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();

    // Détruire les graphiques
    Object.values(this.charts).forEach(chart => chart?.destroy());
  }

  private initializeForm(): void {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    this.filterForm = this.fb.group({
      dateFrom: [startOfMonth],
      dateTo: [now],
      period: ['month'],
      comparison: ['previous_period']
    });

    // IMPORTANT: Ajouter debounceTime et distinctUntilChanged pour éviter les appels multiples
    this.filterForm.valueChanges
      .pipe(
        debounceTime(500), // Attendre 500ms après la dernière modification
        distinctUntilChanged(), // Ne déclencher que si la valeur a vraiment changé
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        // Ne pas recharger lors de l'initialisation
        if (!this.isInitialLoad) {
          this.loadDashboardData();
        }
        this.isInitialLoad = false;
      });
  }

  private setupAutoRefresh(): void {
    interval(this.refreshInterval)
      .pipe(
        takeUntil(this.destroy$),
        switchMap(() => {
          // Ne rafraîchir que si autoRefresh est activé
          if (this.autoRefresh()) {
            return this.dashboardService.getStats(this.filterForm.value);
          }
          return [];
        })
      )
      .subscribe(data => {
        if (data && data.stats) {
          this.updateStats(data.stats);
          this.updateCharts();
        }
      });
  }


  private loadDashboardData(): void {
    // Éviter les appels multiples simultanés
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);

    forkJoin({
      stats: this.dashboardService.getStats(this.filterForm.value),
      charts: this.dashboardService.getChartData(this.filterForm.value),
      activities: this.dashboardService.getRecentActivities()
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          // Vérifier que les données existent
          if (data.stats && data.stats.stats) {
            this.stats.set(data.stats.stats);
          }

          if (data.stats && data.stats.realtime) {
            this.realtimeData.set(data.stats.realtime);
          }

          if (data.charts) {
            this.updateCharts(data.charts);
          }

          if (data.activities) {
            this.realtimeData.update(current => ({
              ...current,
              recent_activities: data.activities
            }));
          }

          this.lastUpdated = new Date();
        },
        error: (error) => {
          console.error('Erreur lors du chargement du dashboard:', error);
          // En cas d'erreur, utiliser des données mock
          const mockData = this.dashboardService.generateMockData();
          this.stats.set(mockData);
        },
        complete: () => {
          this.isLoading.set(false);
        }
      });
  }

  private loadRealtimeData(): void {
    this.dashboardService.getRealtimeData()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          if (data) {
            this.realtimeData.set(data);
          }
        },
        error: (error) => {
          console.error('Erreur lors du chargement des données temps réel:', error);
        }
      });
  }

  private initializeCharts(): void {
    this.initUserGrowthChart();
    this.initSurveyCompletionChart();
    this.initRevenueChart();
    this.initResponseRateChart();
    this.initDeviceDistributionChart();
  }

  private initUserGrowthChart(): void {
    const canvas = document.getElementById('userGrowthChart') as HTMLCanvasElement;
    if (!canvas) return;

    this.charts.userGrowth = new Chart(canvas, {
      type: 'line',
      data: {
        labels: this.getLast30Days(),
        datasets: [
          {
            label: 'Nouveaux utilisateurs',
            data: this.generateRandomData(30, 50, 200),
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            tension: 0.4
          },
          {
            label: 'Utilisateurs actifs',
            data: this.generateRandomData(30, 200, 500),
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            tension: 0.4
          }
        ]
      },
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

  private initSurveyCompletionChart(): void {
    const canvas = document.getElementById('surveyCompletionChart') as HTMLCanvasElement;
    if (!canvas) return;

    this.charts.surveyCompletion = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
        datasets: [
          {
            label: 'Complétés',
            data: [120, 150, 180, 160, 140, 190, 110],
            backgroundColor: '#8b5cf6'
          },
          {
            label: 'Abandonnés',
            data: [20, 30, 25, 35, 20, 15, 10],
            backgroundColor: '#ef4444'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            stacked: true
          },
          y: {
            stacked: true,
            beginAtZero: true
          }
        }
      }
    });
  }

  private initRevenueChart(): void {
    const canvas = document.getElementById('revenueChart') as HTMLCanvasElement;
    if (!canvas) return;

    this.charts.revenueChart = new Chart(canvas, {
      type: 'line',
      data: {
        labels: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun'],
        datasets: [{
          label: 'Revenus (FCFA)',
          data: [1200000, 1900000, 3000000, 2500000, 2800000, 3500000],
          borderColor: '#f59e0b',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          tooltip: {
            callbacks: {
              label: (context) => {
                return `${context.parsed.y.toLocaleString('fr-FR')} FCFA`;
              }
            }
          }
        }
      }
    });
  }

  private initResponseRateChart(): void {
    const canvas = document.getElementById('responseRateChart') as HTMLCanvasElement;
    if (!canvas) return;

    this.charts.responseRate = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: ['Complétés', 'En cours', 'Abandonnés'],
        datasets: [{
          data: [65, 25, 10],
          backgroundColor: ['#10b981', '#3b82f6', '#ef4444']
        }]
      },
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

  private initDeviceDistributionChart(): void {
    const canvas = document.getElementById('deviceChart') as HTMLCanvasElement;
    if (!canvas) return;

    this.charts.deviceDistribution = new Chart(canvas, {
      type: 'pie',
      data: {
        labels: ['Mobile', 'Desktop', 'Tablet'],
        datasets: [{
          data: [55, 35, 10],
          backgroundColor: ['#8b5cf6', '#3b82f6', '#10b981']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });
  }

  private updateStats(stats: any): void {
    this.stats.set(stats);
  }

  private updateCharts(data?: any): void {
    // Mise à jour des graphiques avec les nouvelles données
    if (data && this.charts.userGrowth) {
      this.charts.userGrowth.data.datasets[0].data = data.userGrowth.new;
      this.charts.userGrowth.data.datasets[1].data = data.userGrowth.active;
      this.charts.userGrowth.update();
    }
  }

  // Méthodes utilitaires
  private getLast30Days(): string[] {
    const dates = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      dates.push(date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }));
    }
    return dates;
  }

  private generateRandomData(count: number, min: number, max: number): number[] {
    return Array.from({ length: count }, () =>
      Math.floor(Math.random() * (max - min + 1)) + min
    );
  }

  toggleAutoRefresh(): void {
    this.autoRefresh.update(v => !v);
  }

  exportDashboard(): void {
    // Export PDF ou Excel
    console.log('Exporting dashboard...');
  }

  changePeriod(period: string): void {
    // Éviter de déclencher le valueChanges
    this.isInitialLoad = true;
    this.filterForm.patchValue({ period }, { emitEvent: false });
    this.isInitialLoad = false;

    // Charger manuellement les données
    this.loadDashboardData();
  }

  getHealthIcon(health: string): string {
    const icons = {
      'excellent': 'check_circle',
      'good': 'thumb_up',
      'warning': 'warning',
      'critical': 'error'
    };
    return icons[health as keyof typeof icons] || 'info';
  }

  getHealthColor(health: string): string {
    const colors = {
      'excellent': 'success',
      'good': 'primary',
      'warning': 'warn',
      'critical': 'error'
    };
    return colors[health as keyof typeof colors] || '';
  }
}
