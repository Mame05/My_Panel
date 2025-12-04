// ================================================================
// DASHBOARD COMPONENT SIMPLIFIÉ - VERSION FINALE
// ================================================================
// Fichier: projects/admin-app/src/app/features/dashboard/dashboard.component.ts

import {
  Component,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  inject,
  signal,
  computed,
  effect,
  AfterViewInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil, forkJoin, catchError, of } from 'rxjs';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatRippleModule } from '@angular/material/core';

// Chart.js
import { Chart, registerables } from 'chart.js';

// Services
import { DashboardService, OverviewMetrics, Alert } from './services/dashboard.service';
import { AuthService } from 'projects/shared-services/src/lib/auth/auth.service';
import {MatMenu, MatMenuItem, MatMenuTrigger} from '@angular/material/menu';
import { SurveyAnalysisService } from '../survey-analysis/services/survey-analysis.service';
import { AnalysisStats } from '../survey-analysis/models/survey-analysis.model';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatChipsModule,
    MatProgressBarModule,
    MatSnackBarModule,
    MatRippleModule,
    MatMenuTrigger,
    MatMenu,
    MatMenuItem
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit, OnDestroy, AfterViewInit {

  // ===== VIEWCHILD =====
  @ViewChild('userGrowthChart') userGrowthChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('acquisitionFunnelChart') acquisitionFunnelChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('retentionChart') retentionChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('paymentCostsChart') paymentCostsChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('countryDistributionChart') countryDistributionChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('pointsProjectionChart') pointsProjectionChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('providersChart') providersChartRef!: ElementRef<HTMLCanvasElement>;

  // Services
  private dashboardService = inject(DashboardService);
  private authService = inject(AuthService);
  private snackBar = inject(MatSnackBar);
  private router = inject(Router);
// Services (ajoute après dashboardService)
  private surveyAnalysisService = inject(SurveyAnalysisService);

  // Lifecycle
  private destroy$ = new Subject<void>();
  private charts = new Map<string, Chart>();

  // ===== ÉTAT AVEC SIGNALS =====
  isLoading = signal(true);
  selectedPeriod = signal<'today' | 'week' | 'month' | 'quarter' | 'year'>('today');

  // Données principales
  overview = signal<OverviewMetrics | null>(null);
  trafficUsage = signal<any>(null);
  productionQuality = signal<any>(null);
  economyPayments = signal<any>(null);
  securityFraud = signal<any>(null);
  systemHealth = signal<any>(null);

  // Utilisateurs
  userSegmentation = signal<any>(null);

  // Paiements
  paymentBacklog = signal<any>(null);
  paymentSLA = signal<any>(null);
  paymentCosts = signal<any>(null);
  userOnboardingFunnel = signal<any>(null);
  pointsProjection = signal<any>(null);
  analysisStats = signal<AnalysisStats | null>(null);

  // Alertes
  alerts = signal<Alert[]>([]);

  // ===== USER INFO =====
  currentUser = computed(() => this.authService.currentUser);
  userRole = computed(() => this.currentUser()?.role?.name || 'User');
  isAdmin = computed(() => this.userRole() === 'Admin');

  // ===== COMPUTED VALUES =====
  criticalAlerts = computed(() =>
    this.alerts().filter(a => a.severity === 'critical')
  );

  // ===== FORM CONTROLS =====
  periodControl = new FormControl<'today' | 'week' | 'month' | 'quarter' | 'year'>('today');

  // ===== CONSTRUCTOR =====
  constructor() {
    // Effect pour changement de période
    effect(() => {
      const period = this.selectedPeriod();
      if (period) {
        this.loadDashboardData();
      }
    });
  }

  // ===== LIFECYCLE HOOKS =====

  ngOnInit(): void {
    console.log('🚀 Dashboard Init - Role:', this.userRole());

    this.setupListeners();
    this.loadDashboardData();
  }

  ngAfterViewInit(): void {
    // Attendre que les données soient chargées pour créer les graphiques
    const checkDataInterval = setInterval(() => {
      if (!this.isLoading() && this.trafficUsage()) {
        clearInterval(checkDataInterval);
        setTimeout(() => {
          this.createAllCharts();
        }, 300);
      }
    }, 100);

    // Timeout de sécurité
    setTimeout(() => clearInterval(checkDataInterval), 10000);
  }

  // ===== NOUVELLE MÉTHODE createAllCharts() =====
  private createAllCharts(): void {
    this.createUserGrowthChart();
    this.createAcquisitionFunnelChart();
    this.createRetentionChart();
    this.createPaymentCostsChart();
    this.createCountryDistributionChart();
    this.createPointsProjectionChart();
    this.createProvidersChart();
  }


  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.destroyCharts();
  }

  // ===== SETUP =====

  private setupListeners(): void {
    this.periodControl.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(period => {
        if (period) {
          this.selectedPeriod.set(period);
        }
      });
  }

  // ===== CHARGEMENT DES DONNÉES =====

  loadDashboardData(): void {
    this.isLoading.set(true);
    const period = this.selectedPeriod();

    console.log('📊 Chargement dashboard pour période:', period);

    forkJoin({
      overview: this.dashboardService.getOverview(period).pipe(catchError(() => of(null))),
      traffic: this.dashboardService.getTrafficUsage(period).pipe(catchError(() => of(null))),
      production: this.dashboardService.getProductionQuality(period).pipe(catchError(() => of(null))),
      economy: this.dashboardService.getEconomyPayments(period).pipe(catchError(() => of(null))),
      security: this.dashboardService.getSecurityFraud(period).pipe(catchError(() => of(null))),
      health: this.dashboardService.getSystemHealth().pipe(catchError(() => of(null))),
      segmentation: this.dashboardService.getUserSegmentation().pipe(catchError(() => of(null))),
      paymentBacklog: this.dashboardService.getPaymentBacklog().pipe(catchError(() => of(null))),
      paymentSLA: this.dashboardService.getPaymentSLA().pipe(catchError(() => of(null))),
      paymentCosts: this.dashboardService.getPaymentCosts().pipe(catchError(() => of(null))),
      alerts: this.dashboardService.getRealtimeAlerts().pipe(catchError(() => of([]))),
      onboardingFunnel: this.dashboardService.getUserOnboardingFunnel().pipe(catchError(() => of(null))),
      pointsProjection: this.dashboardService.getPointsProjection().pipe(catchError(() => of(null))),
      analysisStats: this.surveyAnalysisService.getStats().pipe(catchError(() => of(null)))

    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          console.log('✅ Données chargées', data);

          this.overview.set(data.overview);
          this.trafficUsage.set(data.traffic);
          this.productionQuality.set(data.production);
          this.economyPayments.set(data.economy);
          this.securityFraud.set(data.security);
          this.systemHealth.set(data.health);
          this.userSegmentation.set(data.segmentation);
          this.paymentBacklog.set(data.paymentBacklog);
          this.paymentSLA.set(data.paymentSLA);
          this.paymentCosts.set(data.paymentCosts);
          this.alerts.set(data.alerts);
          this.userOnboardingFunnel.set(data.onboardingFunnel);
          this.pointsProjection.set(data.pointsProjection);
          this.analysisStats.set(data.analysisStats);

          this.isLoading.set(false);

          // Recréer le graphique si nécessaire
          if (this.userGrowthChartRef) {
            setTimeout(() => this.createUserGrowthChart(), 100);
          }
        },
        error: (error) => {
          console.error('❌ Erreur chargement dashboard:', error);
          this.isLoading.set(false);
          this.showError('Erreur lors du chargement du dashboard');
        }
      });
  }

  // ===== GRAPHIQUES =====

  private createUserGrowthChart(): void {
    if (!this.userGrowthChartRef) {
      console.warn('❌ userGrowthChartRef pas disponible');
      return;
    }

    const ctx = this.userGrowthChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    // Détruire le graphique existant
    if (this.charts.has('userGrowth')) {
      this.charts.get('userGrowth')?.destroy();
    }

    const traffic = this.trafficUsage();
    if (!traffic) {
      console.warn('⚠️ Pas de données traffic');
      return;
    }

    console.log('✅ Création user growth chart');

    const chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Aujourd\'hui', 'Cette semaine', 'Ce mois'],
        datasets: [{
          label: 'Utilisateurs Actifs',
          data: [traffic.dau, traffic.wau, traffic.mau],
          borderColor: '#f97316',
          backgroundColor: 'rgba(249, 115, 22, 0.1)',
          tension: 0.4,
          fill: true,
          pointRadius: 6,
          pointBackgroundColor: '#f97316',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointHoverRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            padding: 12,
            titleColor: '#fff',
            bodyColor: '#fff',
            borderColor: '#f97316',
            borderWidth: 1,
            displayColors: false,
            callbacks: {
              label: (context) => `${this.formatNumber(context.raw as number)} utilisateurs`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            },
            ticks: {
              callback: (value) => this.formatNumber(value as number)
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

    this.charts.set('userGrowth', chart);
  }


  // ===== GRAPHIQUES =====

  private createAcquisitionFunnelChart(): void {
    if (!this.acquisitionFunnelChartRef) return;

    const ctx = this.acquisitionFunnelChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('acquisitionFunnel')) {
      this.charts.get('acquisitionFunnel')?.destroy();
    }

    const funnel = this.userOnboardingFunnel();
    if (!funnel) return;

    const chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Inscriptions', 'Email vérifié', 'Tél vérifié', '1er sondage'],
        datasets: [{
          label: 'Utilisateurs',
          data: [
            funnel.funnel.registrations,
            funnel.funnel.email_verified,
            funnel.funnel.phone_verified,
            funnel.funnel.first_survey_completed
          ],
          backgroundColor: [
            'rgba(249, 115, 22, 0.9)',
            'rgba(249, 115, 22, 0.7)',
            'rgba(249, 115, 22, 0.5)',
            'rgba(16, 185, 129, 0.8)'
          ],
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              afterLabel: (context) => {
                const rates = [
                  100,
                  funnel.conversion_rates.registration_to_email,
                  funnel.conversion_rates.email_to_phone,
                  funnel.conversion_rates.overall
                ];
                return `Taux: ${rates[context.dataIndex].toFixed(1)}%`;
              }
            }
          }
        }
      }
    });

    this.charts.set('acquisitionFunnel', chart);
  }

  private createRetentionChart(): void {
    if (!this.retentionChartRef) return;

    const ctx = this.retentionChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('retention')) {
      this.charts.get('retention')?.destroy();
    }

    const traffic = this.trafficUsage();
    if (!traffic) return;

    const chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Jour 0', 'Jour 1', 'Jour 7'],
        datasets: [{
          label: 'Rétention (%)',
          data: [100, traffic.retention.day_1, traffic.retention.day_7],
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          tension: 0.4,
          fill: true,
          pointRadius: 8,
          pointBackgroundColor: '#10b981',
          pointBorderColor: '#fff',
          pointBorderWidth: 3,
          pointHoverRadius: 10
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => `${context?.parsed.y!.toFixed(1)}% des utilisateurs`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            ticks: {
              callback: (value) => `${value}%`
            }
          }
        }
      }
    });

    this.charts.set('retention', chart);
  }

  private createPaymentCostsChart(): void {
    if (!this.paymentCostsChartRef) return;

    const ctx = this.paymentCostsChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('paymentCosts')) {
      this.charts.get('paymentCosts')?.destroy();
    }

    const costs = this.paymentCosts();
    if (!costs?.trend) return;

    const chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: costs.trend.map((t: any) => new Date(t.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })),
        datasets: [
          {
            label: 'Montant payé (FCFA)',
            data: costs.trend.map((t: any) => t.amount),
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            tension: 0.4,
            fill: true
          },
          {
            label: 'Frais (FCFA)',
            data: costs.trend.map((t: any) => t.fees),
            borderColor: '#ef4444',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            tension: 0.4,
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          tooltip: {
            callbacks: {
              label: (context) => `${context.dataset.label}: ${this.formatCurrency(context.raw as number)}`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (value) => this.formatCurrency(value as number)
            }
          }
        }
      }
    });

    this.charts.set('paymentCosts', chart);
  }

  private createCountryDistributionChart(): void {
    if (!this.countryDistributionChartRef) return;

    const ctx = this.countryDistributionChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('countryDistribution')) {
      this.charts.get('countryDistribution')?.destroy();
    }

    const countries = this.getTopCountries().slice(0, 10);
    if (countries.length === 0) return;

    const chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: countries.map((c: any) => c.country),
        datasets: [{
          label: 'Utilisateurs',
          data: countries.map((c: any) => c.count),
          backgroundColor: '#f97316',
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        }
      }
    });

    this.charts.set('countryDistribution', chart);
  }

  private createPointsProjectionChart(): void {
    if (!this.pointsProjectionChartRef) return;

    const ctx = this.pointsProjectionChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('pointsProjection')) {
      this.charts.get('pointsProjection')?.destroy();
    }

    const projection = this.pointsProjection();
    if (!projection) return;

    const chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Actuel/jour', '30 jours', '90 jours', '180 jours'],
        datasets: [{
          label: 'Points',
          data: [
            projection.current_daily_avg,
            projection.projections.next_30_days,
            projection.projections.next_90_days,
            projection.projections.next_180_days
          ],
          backgroundColor: ['#3b82f6', '#60a5fa', '#93c5fd', '#dbeafe'],
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => `${this.formatNumber(context.raw as number)} points`
            }
          }
        }
      }
    });

    this.charts.set('pointsProjection', chart);
  }

  private createProvidersChart(): void {
    if (!this.providersChartRef) return;

    const ctx = this.providersChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('providers')) {
      this.charts.get('providers')?.destroy();
    }

    const providers = this.getPaymentProviders();
    if (providers.length === 0) return;

    const chart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: providers.map((p: any) => `${p.provider} (${p.method})`),
        datasets: [{
          data: providers.map((p: any) => p.gross_amount),
          backgroundColor: [
            '#f97316',
            '#fb923c',
            '#fbbf24',
            '#fcd34d',
            '#fde68a'
          ]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom'
          },
          tooltip: {
            callbacks: {
              label: (context) => `${context.label}: ${this.formatCurrency(context.raw as number)}`
            }
          }
        }
      }
    });

    this.charts.set('providers', chart);
  }


  private destroyCharts(): void {
    this.charts.forEach(chart => chart.destroy());
    this.charts.clear();
  }


// ===== GETTERS POUR ACQUISITION =====
  getRegistrations(): number {
    return this.userOnboardingFunnel()?.funnel.registrations || 0;
  }

  getEmailVerified(): number {
    return this.userOnboardingFunnel()?.funnel.email_verified || 0;
  }

  getPhoneVerified(): number {
    return this.userOnboardingFunnel()?.funnel.phone_verified || 0;
  }

  getFirstSurveyCompleted(): number {
    return this.userOnboardingFunnel()?.funnel.first_survey_completed || 0;
  }

  getEmailVerificationRate(): number {
    return this.userOnboardingFunnel()?.conversion_rates.registration_to_email || 0;
  }

  getPhoneVerificationRate(): number {
    return this.userOnboardingFunnel()?.conversion_rates.email_to_phone || 0;
  }

  getOverallConversionRate(): number {
    return this.userOnboardingFunnel()?.conversion_rates.overall || 0;
  }

// ===== GETTERS POUR RÉTENTION =====
  getRetentionDay1(): number {
    return this.trafficUsage()?.retention.day_1 || 0;
  }

  getRetentionDay7(): number {
    return this.trafficUsage()?.retention.day_7 || 0;
  }

  getDay1CohortSize(): number {
    return this.trafficUsage()?.retention.day_1_cohort_size || 0;
  }

  getDay7CohortSize(): number {
    return this.trafficUsage()?.retention.day_7_cohort_size || 0;
  }

// ===== GETTERS POUR COÛTS =====
  getMonthlyNetPaid(): number {
    return this.paymentCosts()?.current_month?.net_paid || 0;
  }

  getPaymentCostsTrend(): any[] {
    return this.paymentCosts()?.trend || [];
  }

// ===== GETTERS POUR PAYS =====
  getTopCountries(): any[] {
    return this.userSegmentation()?.by_country || [];
  }

// ===== GETTERS POUR PROJECTION =====
  getCurrentDailyAvg(): number {
    return this.pointsProjection()?.current_daily_avg || 0;
  }

  getProjection30Days(): number {
    return this.pointsProjection()?.projections.next_30_days || 0;
  }

  getProjection90Days(): number {
    return this.pointsProjection()?.projections.next_90_days || 0;
  }

  getProjection180Days(): number {
    return this.pointsProjection()?.projections.next_180_days || 0;
  }

  getGrowthFactor(): number {
    return this.pointsProjection()?.growth_factor || 0;
  }

// ===== GETTERS POUR PROVIDERS =====
  getPaymentProviders(): any[] {
    return this.paymentCosts()?.by_provider || [];
  }

  getTotalProvidersAmount(): number {
    const providers = this.getPaymentProviders();
    return providers.reduce((sum, p) => sum + p.gross_amount, 0);
  }


  // ===== GETTERS POUR UTILISATEURS =====

  getTotalUsers(): number {
    return this.userSegmentation()?.total_users || 0;
  }

  getDAU(): number {
    return this.trafficUsage()?.dau || 0;
  }

  getWAU(): number {
    return this.trafficUsage()?.wau || 0;
  }

  getMAU(): number {
    return this.trafficUsage()?.mau || 0;
  }

  getActivationRate(): number {
    return this.trafficUsage()?.activation_rate || 0;
  }

  // ===== GETTERS POUR SONDAGES =====

  getTotalSurveys(): number {
    return this.productionQuality()?.surveys?.total || 0;
  }

  getActiveSurveys(): number {
    return this.productionQuality()?.surveys?.active || 0;
  }

  getDraftSurveys(): number {
    return this.productionQuality()?.surveys?.draft || 0;
  }

  getCompletedSurveys(): number {
    return this.productionQuality()?.surveys?.completed || 0;
  }

  getTopSurveys(): any[] {
    return this.productionQuality()?.top_surveys || [];
  }

  // ===== GETTERS POUR PAIEMENTS =====

  getPendingPaymentsCount(): number {
    const backlog = this.paymentBacklog();
    if (!backlog) return 0;

    const pendingData = backlog.by_status?.find((s: any) => s.status === 'pending');
    return pendingData?.count || 0;
  }

  getPendingPaymentsAmount(): number {
    const backlog = this.paymentBacklog();
    if (!backlog) return 0;

    const pendingData = backlog.by_status?.find((s: any) => s.status === 'pending');
    return pendingData?.total_amount || 0;
  }

  getSLARate(): number {
    return this.paymentSLA()?.sla_compliance_rate || 100;
  }

  getMonthlyPayouts(): number {
    return this.paymentCosts()?.current_month?.total_paid || 0;
  }

  getMonthlyFees(): number {
    return this.paymentCosts()?.current_month?.total_fees || 0;
  }

  // ===== GETTERS POUR POINTS =====

  getAvailablePoints(): number {
    return this.economyPayments()?.points?.available || 0;
  }

  getTotalPointsEarned(): number {
    return this.economyPayments()?.points?.total_earned || 0;
  }

  // ===== GETTERS POUR SÉCURITÉ & SANTÉ =====

  getSystemHealthScore(): number {
    const health = this.systemHealth();
    if (!health) return 0;

    const uptimeScore = health.uptime_percentage * 0.5;
    const errorScore = (100 - health.error_rate) * 0.3;
    const latencyScore = Math.max(0, 100 - (health.latency_ms / 10)) * 0.2;

    return Math.round(uptimeScore + errorScore + latencyScore);
  }

  getHealthIcon(): string {
    const score = this.getSystemHealthScore();
    if (score >= 90) return 'check_circle';
    if (score >= 70) return 'warning';
    return 'error';
  }

  getUptime(): number {
    return this.systemHealth()?.uptime_percentage || 0;
  }

  getLatency(): number {
    return this.systemHealth()?.latency_ms || 0;
  }

  getSuspiciousAccounts(): number {
    return this.securityFraud()?.suspicious_accounts || 0;
  }

  getCriticalEvents(): number {
    return this.securityFraud()?.critical_events || 0;
  }

  // ===== ACTIONS =====

  refreshDashboard(): void {
    console.log('🔄 Refresh manuel du dashboard');
    this.loadDashboardData();
    this.showSuccess('Dashboard actualisé');
  }

  exportDashboard(): void {
    const data = {
      overview: this.overview(),
      traffic: this.trafficUsage(),
      production: this.productionQuality(),
      economy: this.economyPayments(),
      security: this.securityFraud(),
      health: this.systemHealth(),
      segmentation: this.userSegmentation(),
      payments: {
        backlog: this.paymentBacklog(),
        sla: this.paymentSLA(),
        costs: this.paymentCosts()
      },
      exported_at: new Date()
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dashboard_${new Date().toISOString()}.json`;
    a.click();
    window.URL.revokeObjectURL(url);

    this.showSuccess('Export réussi');
  }

  viewSurvey(surveyId: number): void {
    this.router.navigate(['/surveys', surveyId]);
  }

  acknowledgeAlert(alert: Alert): void {
    this.alerts.update(alerts => alerts.filter(a => a.id !== alert.id));
    this.showSuccess('Alerte confirmée');
  }

  // ===== HELPERS =====

  formatCurrency(value: number | null | undefined): string {
    return this.dashboardService.formatCurrency(value);
  }

  formatNumber(value: number | null | undefined): string {
    return this.dashboardService.formatNumber(value);
  }

  formatPercentage(value: number | null | undefined): string {
    return this.dashboardService.formatPercentage(value);
  }

  getSeverityColor(severity: string): string {
    return this.dashboardService.getSeverityColor(severity);
  }

  canExport(): boolean {
    return this.isAdmin();
  }

  // ===== NOTIFICATIONS =====

  private showSuccess(message: string): void {
    this.snackBar.open(message, 'OK', {
      duration: 3000,
      panelClass: ['success-snackbar'],
      horizontalPosition: 'right',
      verticalPosition: 'top'
    });
  }

  private showError(message: string): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 5000,
      panelClass: ['error-snackbar'],
      horizontalPosition: 'right',
      verticalPosition: 'top'
    });
  }

  getTotalAnalyses(): number {
    return this.analysisStats()?.total || 0;
  }

  getPublishedAnalyses(): number {
    return this.analysisStats()?.published || 0;
  }

  getDraftAnalyses(): number {
    return this.analysisStats()?.draft || 0;
  }

  getTotalAnalysisViews(): number {
    return this.analysisStats()?.totalViews || 0;
  }

  getTotalAnalysisLikes(): number {
    return this.analysisStats()?.totalLikes || 0;
  }

  getAvgAnalysisViews(): number {
    return this.analysisStats()?.avgViews || 0;
  }

}
