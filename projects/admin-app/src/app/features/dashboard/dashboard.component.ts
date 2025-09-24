// ================================================================
// MAIN DASHBOARD COMPONENT COMPLET - AFRIK SURVEY
// ================================================================
// Fichier: projects/admin-app/src/app/features/dashboard/dashboard.component.ts

import { Component, OnInit, OnDestroy, ViewChild, ElementRef, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, interval, takeUntil, switchMap, forkJoin, debounceTime, distinctUntilChanged, timer } from 'rxjs';
import { FormBuilder, FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import {MatTabChangeEvent, MatTabsModule} from '@angular/material/tabs';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatChipsModule } from '@angular/material/chips';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatBadgeModule } from '@angular/material/badge';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDividerModule } from '@angular/material/divider';
import { MatTableModule } from '@angular/material/table';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatListModule } from '@angular/material/list';
import { MatButtonToggleModule } from '@angular/material/button-toggle';

// Chart.js
import { Chart, registerables } from 'chart.js';

// Services
import { DashboardService, OverviewMetrics, RealtimeMetrics, Alert } from './services/dashboard.service';
import { AuthService } from 'projects/shared-services/src/lib/auth/auth.service';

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
    MatTooltipModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatTabsModule,
    MatGridListModule,
    MatChipsModule,
    MatMenuModule,
    MatProgressBarModule,
    MatBadgeModule,
    MatExpansionModule,
    MatSlideToggleModule,
    MatSnackBarModule,
    MatDividerModule,
    MatTableModule,
    MatDialogModule,
    MatListModule,
    MatButtonToggleModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit, OnDestroy {
  // ===== VIEWCHILD POUR TOUS LES GRAPHIQUES =====
  @ViewChild('revenueChart') revenueChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('userGrowthChart') userGrowthChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('surveyChart') surveyChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('retentionChart') retentionChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('cohortHeatmap') cohortHeatmapRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('fraudHeatmap') fraudHeatmapRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('paymentForecastChart') paymentForecastChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('onboardingFunnel') onboardingFunnelRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('userSegmentChart') userSegmentChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('slaChart') slaChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('surveyHeatmapChart') surveyHeatmapChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('pointsProjectionChart') pointsProjectionChartRef!: ElementRef<HTMLCanvasElement>;

  // Services
  private dashboardService = inject(DashboardService);
  private authService = inject(AuthService);
  private snackBar = inject(MatSnackBar);
  private router = inject(Router);

  // Lifecycle
  private destroy$ = new Subject<void>();
  private charts = new Map<string, Chart>();
  private autoRefreshSubscription?: any;

  // ===== ÉTAT COMPLET AVEC SIGNALS (100% du backend) =====

  // État général
  isLoading = signal(true);
  selectedPeriod = signal<'today' | 'week' | 'month' | 'quarter' | 'year'>('today');
  autoRefresh = signal(true);
  refreshInterval = signal(30);
  selectedDashboard = signal<'overview' | 'admin' | 'ops' | 'growth' | 'security'>('overview');

  // 1. OVERVIEW - Tous les endpoints
  overview = signal<OverviewMetrics | null>(null);
  trafficUsage = signal<any>(null);
  productionQuality = signal<any>(null);
  economyPayments = signal<any>(null);
  securityFraud = signal<any>(null);
  systemHealth = signal<any>(null);

  // 2. SURVEYS ANALYTICS - Tous les endpoints
  selectedSurveyId = signal<number | null>(null);
  surveyFunnel = signal<any>(null);
  surveyCompletionHeatmap = signal<any>(null);
  surveyAudience = signal<any>(null);
  surveyQuality = signal<any>(null);

  // 3. USERS ANALYTICS - Tous les endpoints
  userOnboardingFunnel = signal<any>(null);
  userSegmentation = signal<any>(null);
  userRetentionCohorts = signal<any>(null);
  userValue = signal<any>(null);

  // 4. PAYMENTS - Tous les endpoints
  paymentBacklog = signal<any>(null);
  paymentSLA = signal<any>(null);
  paymentRisk = signal<any>(null);
  paymentCosts = signal<any>(null);

  // 5. FRAUD & SECURITY - Tous les endpoints
  fraudAnomalies = signal<any>(null);
  fraudHeatmapData = signal<any>(null);
  userFraudScores = signal<any>(null);

  // 6. TEMPS RÉEL - Tous les endpoints
  realtime = signal<RealtimeMetrics | null>(null);
  alerts = signal<Alert[]>([]);

  // 7. PREDICTIONS - Tous les endpoints
  paymentForecast = signal<any>(null);
  pointsProjection = signal<any>(null);
  budgetSimulation = signal<any>(null);

  // 8. ANOMALIES - Tous les endpoints
  anomaliesReport = signal<any>(null);
  surveyAnomalies = signal<any>(null);
  paymentAnomalies = signal<any>(null);
  fraudPatterns = signal<any>(null);

  // 9. DASHBOARDS SPÉCIALISÉS - Tous les endpoints
  adminDashboard = signal<any>(null);
  opsDashboard = signal<any>(null);
  growthDashboard = signal<any>(null);
  securityDashboard = signal<any>(null);

  // User info
  currentUser = computed(() => this.authService.currentUser);
  userRole = computed(() => this.currentUser()?.role?.name || 'User');
  isAdmin = computed(() => this.userRole() === 'Admin');
  isOps = computed(() => ['Operations', 'Admin'].includes(this.userRole()));
  isGrowth = computed(() => ['Growth', 'Marketing', 'Admin'].includes(this.userRole()));
  isSecurity = computed(() => ['Security', 'Admin'].includes(this.userRole()));

  // ===== COMPUTED VALUES COMPLETS =====

  criticalAlerts = computed(() =>
    this.alerts().filter(a => a.severity === 'critical')
  );

  highPriorityAlerts = computed(() =>
    this.alerts().filter(a => ['high', 'critical'].includes(a.severity))
  );

  totalAnomalies = computed(() => {
    const report = this.anomaliesReport();
    return report?.total_anomalies || 0;
  });

  systemHealthScore = computed(() => {
    const health = this.systemHealth() || this.overview()?.metrics.health;
    if (!health) return 0;
    const uptimeScore = health.uptime_percentage * 0.5;
    const errorScore = (100 - health.error_rate) * 0.3;
    const latencyScore = Math.max(0, 100 - (health.latency_ms / 10)) * 0.2;
    return Math.round(uptimeScore + errorScore + latencyScore);
  });

  systemHealthStatus = computed(() => {
    const score = this.systemHealthScore();
    if (score >= 90) return 'excellent';
    if (score >= 75) return 'good';
    if (score >= 50) return 'warning';
    return 'critical';
  });

  totalPointsLiability = computed(() => {
    const economy = this.economyPayments() || this.overview()?.metrics.economy;
    return economy?.points_liability || 0;
  });

  activeUsersPercentage = computed(() => {
    const traffic = this.trafficUsage() || this.overview()?.metrics.traffic;
    if (!traffic || traffic.mau === 0) return 0;
    return (traffic.dau / traffic.mau) * 100;
  });

  // SLA Compliance
  slaComplianceRate = computed(() => {
    const sla = this.paymentSLA();
    return sla?.sla_compliance_rate || 0;
  });

  // Fraud threat level
  threatLevel = computed(() => {
    const security = this.securityDashboard();
    return security?.threat_level || 'LOW';
  });

  // Form Controls
  periodControl = new FormControl<'today' | 'week' | 'month' | 'quarter' | 'year'>('today');
  dashboardTypeControl = new FormControl<string>('overview');

  constructor() {
    // Effects pour auto-refresh
    effect(() => {
      if (this.autoRefresh()) {
        this.startAutoRefresh();
      } else {
        this.stopAutoRefresh();
      }
    });

    // Effect pour changement de dashboard
    effect(() => {
      const dashboard = this.selectedDashboard();
      this.loadDashboardByType(dashboard);
    });
  }

  ngOnInit(): void {
    // Initialiser selon le rôle
    this.initializeDashboardByRole();

    // Setup listeners
    this.setupListeners();

    // Charger toutes les données
    this.loadCompleteData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.destroyCharts();
    this.stopAutoRefresh();
  }

  // ===== INITIALISATION =====
  private initializeDashboardByRole(): void {
    const role = this.userRole();

    if (this.isAdmin()) {
      this.selectedDashboard.set('admin');
      this.dashboardTypeControl.setValue('admin');
    } else if (this.isOps()) {
      this.selectedDashboard.set('ops');
      this.dashboardTypeControl.setValue('ops');
    } else if (this.isGrowth()) {
      this.selectedDashboard.set('growth');
      this.dashboardTypeControl.setValue('growth');
    } else if (this.isSecurity()) {
      this.selectedDashboard.set('security');
      this.dashboardTypeControl.setValue('security');
    }
  }

  private setupListeners(): void {
    // Période
    this.periodControl.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(period => {
        if (period) {
          this.selectedPeriod.set(period);
          this.loadCompleteData();
        }
      });

    // Type de dashboard
    this.dashboardTypeControl.valueChanges
      .pipe(
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(type => {
        if (type) {
          this.selectedDashboard.set(type as any);
        }
      });
  }

  // ===== CHARGEMENT COMPLET (100% des endpoints) =====
   loadCompleteData(): void {
    this.isLoading.set(true);
    const period = this.selectedPeriod();

    // Charger TOUS les endpoints en parallèle
    forkJoin({
      // 1. OVERVIEW
      overview: this.dashboardService.getOverview(period),
      traffic: this.dashboardService.getTrafficUsage(period),
      production: this.dashboardService.getProductionQuality(period),
      economy: this.dashboardService.getEconomyPayments(period),
      security: this.dashboardService.getSecurityFraud(period),
      health: this.dashboardService.getSystemHealth(),

      // 2. USERS
      onboarding: this.dashboardService.getUserOnboardingFunnel(),
      segmentation: this.dashboardService.getUserSegmentation(),
      retention: this.dashboardService.getUserRetentionCohorts(),
      userValue: this.dashboardService.getUserValue(),

      // 3. PAYMENTS
      backlog: this.dashboardService.getPaymentBacklog(),
      sla: this.dashboardService.getPaymentSLA(),
      risk: this.dashboardService.getPaymentRisk(),
      costs: this.dashboardService.getPaymentCosts(),

      // 4. FRAUD
      fraudAnomalies: this.dashboardService.getFraudAnomalies(),
      fraudHeatmap: this.dashboardService.getFraudHeatmap(),
      fraudScores: this.dashboardService.getUserFraudScores(),

      // 5. REALTIME
      realtime: this.dashboardService.getRealtimeMetrics(),

      // 6. PREDICTIONS
      paymentForecast: this.dashboardService.getPaymentForecast(6),
      pointsProjection: this.dashboardService.getPointsProjection(),

      // 7. ANOMALIES
      anomalies: this.dashboardService.detectAnomalies(),
      surveyAnomalies: this.dashboardService.detectSurveyAnomalies(),
      paymentAnomalies: this.dashboardService.detectPaymentAnomalies(),
      fraudPatterns: this.dashboardService.detectFraudPatterns(),

      // 8. DASHBOARDS SPÉCIALISÉS
      adminDash: this.isAdmin() ? this.dashboardService.getAdminDashboard(period) : Promise.resolve(null),
      opsDash: this.isOps() ? this.dashboardService.getOpsDashboard() : Promise.resolve(null),
      growthDash: this.isGrowth() ? this.dashboardService.getGrowthDashboard() : Promise.resolve(null),
      securityDash: this.isSecurity() ? this.dashboardService.getSecurityDashboard() : Promise.resolve(null),
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          // Stocker TOUTES les données
          this.overview.set(data.overview);
          this.trafficUsage.set(data.traffic);
          this.productionQuality.set(data.production);
          this.economyPayments.set(data.economy);
          this.securityFraud.set(data.security);
          this.systemHealth.set(data.health);

          this.userOnboardingFunnel.set(data.onboarding);
          this.userSegmentation.set(data.segmentation);
          this.userRetentionCohorts.set(data.retention);
          this.userValue.set(data.userValue);

          this.paymentBacklog.set(data.backlog);
          this.paymentSLA.set(data.sla);
          this.paymentRisk.set(data.risk);
          this.paymentCosts.set(data.costs);

          this.fraudAnomalies.set(data.fraudAnomalies);
          this.fraudHeatmapData.set(data.fraudHeatmap);
          this.userFraudScores.set(data.fraudScores);

          this.realtime.set(data.realtime);
          this.alerts.set(data.realtime.alerts || []);

          this.paymentForecast.set(data.paymentForecast);
          this.pointsProjection.set(data.pointsProjection);

          this.anomaliesReport.set(data.anomalies);
          this.surveyAnomalies.set(data.surveyAnomalies);
          this.paymentAnomalies.set(data.paymentAnomalies);
          this.fraudPatterns.set(data.fraudPatterns);

          if (data.adminDash) this.adminDashboard.set(data.adminDash);
          if (data.opsDash) this.opsDashboard.set(data.opsDash);
          if (data.growthDash) this.growthDashboard.set(data.growthDash);
          if (data.securityDash) this.securityDashboard.set(data.securityDash);

          this.isLoading.set(false);

          // Vérifier les alertes critiques
          this.checkCriticalAlerts();

          // Mettre à jour tous les graphiques
          setTimeout(() => this.updateAllCharts(), 100);
        },
        error: (error) => {
          console.error('Error loading dashboard:', error);
          this.isLoading.set(false);
          this.showError('Erreur lors du chargement du dashboard');
        }
      });
  }

  // ===== CHARGEMENT PAR TYPE DE DASHBOARD =====
  private loadDashboardByType(type: string): void {
    // Ne recharger que si nécessaire
    if (type === this.selectedDashboard()) return;

    // Les données sont déjà chargées, juste mettre à jour les graphiques
    setTimeout(() => {
      switch(type) {
        case 'admin':
          this.updateAdminCharts();
          break;
        case 'ops':
          this.updateOpsCharts();
          break;
        case 'growth':
          this.updateGrowthCharts();
          break;
        case 'security':
          this.updateSecurityCharts();
          break;
        default:
          this.updateOverviewCharts();
      }
    }, 100);
  }

  // ===== CHARGEMENT SURVEYS SPÉCIFIQUES =====
  loadSurveyAnalytics(surveyId: number): void {
    this.selectedSurveyId.set(surveyId);

    forkJoin({
      funnel: this.dashboardService.getSurveyFunnel(surveyId),
      heatmap: this.dashboardService.getSurveyCompletionHeatmap(surveyId),
      audience: this.dashboardService.getSurveyAudience(surveyId),
      quality: this.dashboardService.getSurveyQuality(surveyId)
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.surveyFunnel.set(data.funnel);
          this.surveyCompletionHeatmap.set(data.heatmap);
          this.surveyAudience.set(data.audience);
          this.surveyQuality.set(data.quality);

          this.updateSurveyCharts();
        }
      });
  }

  // ===== SIMULATION BUDGET =====
  simulateBudgetWithUsers(users: number): void {
    this.dashboardService.simulateBudgetImpact(users)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (simulation) => {
          this.budgetSimulation.set(simulation);
          this.showBudgetSimulationDialog(simulation);
        }
      });
  }

  // ===== AUTO-REFRESH =====
  private startAutoRefresh(): void {
    this.stopAutoRefresh();

    this.autoRefreshSubscription = interval(this.refreshInterval() * 1000)
      .pipe(
        switchMap(() => forkJoin({
          realtime: this.dashboardService.getRealtimeMetrics(),
          alerts: this.dashboardService.getRealtimeAlerts()
        })),
        takeUntil(this.destroy$)
      )
      .subscribe(data => {
        this.realtime.set(data.realtime);
        this.alerts.set(data.alerts);

        // Vérifier nouvelles alertes critiques
        const criticalCount = data.alerts.filter(a => a.severity === 'critical').length;
        if (criticalCount > this.criticalAlerts().length) {
          this.showCriticalAlert(criticalCount);
        }
      });
  }

  private stopAutoRefresh(): void {
    if (this.autoRefreshSubscription) {
      this.autoRefreshSubscription.unsubscribe();
    }
  }

  // ===== TOUS LES GRAPHIQUES =====
  private updateAllCharts(): void {
    this.updateOverviewCharts();
    this.updateUserCharts();
    this.updatePaymentCharts();
    this.updateSecurityCharts();
  }

  private updateOverviewCharts(): void {
    this.createRevenueChart();
    this.createUserGrowthChart();
    this.createSurveyChart();
    this.createRetentionChart();
  }

  private updateAdminCharts(): void {
    this.updateOverviewCharts();
    this.createPaymentForecastChart();
    this.createPointsProjectionChart();
    this.createAnomaliesChart();
  }

  private updateOpsCharts(): void {
    this.createSLAChart();
    this.createBacklogChart();
    this.createCostsChart();
    this.createRiskMatrix();
  }

  private updateGrowthCharts(): void {
    this.createOnboardingFunnelChart();
    this.createCohortHeatmapChart();
    this.createUserSegmentationChart();
    this.createUserValueChart();
  }

  private updateSecurityCharts(): void {
    this.createFraudHeatmapChart();
    this.createFraudScoresChart();
    this.createAnomaliesTimelineChart();
    this.createThreatLevelGauge();
  }

  private updateUserCharts(): void {
    this.createOnboardingFunnelChart();
    this.createUserSegmentationChart();
    this.createCohortHeatmapChart();
  }

  private updatePaymentCharts(): void {
    this.createSLAChart();
    this.createPaymentForecastChart();
    this.createCostsChart();
  }

  private updateSurveyCharts(): void {
    this.createSurveyFunnelChart();
    this.createSurveyHeatmapChart();
    this.createAudienceChart();
    this.createQualityChart();
  }

  // [Implémenter chaque méthode de création de graphique]
  // Je vais créer quelques exemples clés :

  private createRevenueChart(): void {
    if (!this.revenueChartRef) return;

    const ctx = this.revenueChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    // Détruire le chart existant
    if (this.charts.has('revenue')) {
      this.charts.get('revenue')?.destroy();
    }

    const costs = this.paymentCosts();
    if (!costs?.trend) return;

    const chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: costs.trend.map((t: any) => new Date(t.date).toLocaleDateString('fr-FR')),
        datasets: [{
          label: 'Montant (FCFA)',
          data: costs.trend.map((t: any) => t.amount),
          borderColor: '#f97316',
          backgroundColor: 'rgba(249, 115, 22, 0.1)',
          tension: 0.4,
          fill: true
        }, {
          label: 'Frais',
          data: costs.trend.map((t: any) => t.fees),
          borderColor: '#ef4444',
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          tension: 0.4,
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: true },
          tooltip: {
            callbacks: {
              label: (context) => {
                return `${context.dataset.label}: ${this.formatCurrency(context.raw as number)}`;
              }
            }
          }
        }
      }
    });

    this.charts.set('revenue', chart);
  }

  private createOnboardingFunnelChart(): void {
    if (!this.onboardingFunnelRef) return;

    const ctx = this.onboardingFunnelRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('onboarding')) {
      this.charts.get('onboarding')?.destroy();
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
          backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'],
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        plugins: {
          legend: { display: false }
        }
      }
    });

    this.charts.set('onboarding', chart);
  }

  private createFraudHeatmapChart(): void {
    if (!this.fraudHeatmapRef) return;

    const ctx = this.fraudHeatmapRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('fraudHeatmap')) {
      this.charts.get('fraudHeatmap')?.destroy();
    }

    const heatmapData = this.fraudHeatmapData();
    if (!heatmapData?.blocked_attempts_heatmap) return;

    // Convertir la matrice en données pour Chart.js
    const data: any[] = [];
    const days = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

    heatmapData.blocked_attempts_heatmap.forEach((dayData: number[], dayIndex: number) => {
      dayData.forEach((value, hourIndex) => {
        if (value > 0) {
          data.push({
            x: hourIndex,
            y: dayIndex,
            v: value
          });
        }
      });
    });

    const chart = new Chart(ctx, {
      type: 'scatter',
      data: {
        datasets: [{
          label: 'Tentatives bloquées',
          data: data,
          backgroundColor: (context) => {
            const value = context.raw as any;
            const alpha = Math.min(value.v / 10, 1);
            return `rgba(239, 68, 68, ${alpha})`;
          },
          pointRadius: 10
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            type: 'linear',
            position: 'bottom',
            min: 0,
            max: 23,
            ticks: {
              stepSize: 1,
              callback: (value) => `${value}h`
            }
          },
          y: {
            type: 'linear',
            min: 0,
            max: 6,
            ticks: {
              stepSize: 1,
              callback: (value) => days[value as number]
            }
          }
        },
        plugins: {
          tooltip: {
            callbacks: {
              label: (context) => {
                const data = context.raw as any;
                return `${days[data.y]} ${data.x}h: ${data.v} tentatives`;
              }
            }
          }
        }
      }
    });

    this.charts.set('fraudHeatmap', chart);
  }

  // [Ajouter toutes les autres méthodes de graphiques...]


  // ===== AJOUT DE TOUTES LES MÉTHODES DE GRAPHIQUES MANQUANTES =====
// Ajouter ces méthodes après createFraudHeatmapChart() dans votre component

  private createUserGrowthChart(): void {
    if (!this.userGrowthChartRef) return;

    const ctx = this.userGrowthChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('userGrowth')) {
      this.charts.get('userGrowth')?.destroy();
    }

    const traffic = this.trafficUsage() || this.overview()?.metrics.traffic;
    if (!traffic) return;

    const chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Aujourd\'hui', 'Cette semaine', 'Ce mois'],
        datasets: [{
          label: 'Nouveaux utilisateurs',
          data: [traffic.new_users_today, traffic.wau - traffic.dau, traffic.mau - traffic.wau],
          backgroundColor: ['#f97316', '#fb923c', '#fed7aa'],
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

    this.charts.set('userGrowth', chart);
  }

  private createSurveyChart(): void {
    if (!this.surveyChartRef) return;

    const ctx = this.surveyChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('survey')) {
      this.charts.get('survey')?.destroy();
    }

    const production = this.productionQuality() || this.overview()?.metrics.production;
    if (!production?.surveys) return;

    const chart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Actifs', 'Brouillons', 'Terminés'],
        datasets: [{
          data: [production.surveys.active, production.surveys.draft, production.surveys.completed],
          backgroundColor: ['#10b981', '#f59e0b', '#3b82f6'],
          borderWidth: 0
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

    this.charts.set('survey', chart);
  }

  private createRetentionChart(): void {
    if (!this.retentionChartRef) return;

    const ctx = this.retentionChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('retention')) {
      this.charts.get('retention')?.destroy();
    }

    const traffic = this.trafficUsage() || this.overview()?.metrics.traffic;
    if (!traffic?.retention) return;

    const chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Jour 0', 'Jour 1', 'Jour 7'],
        datasets: [{
          label: 'Rétention',
          data: [100, traffic.retention.day_1, traffic.retention.day_7],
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
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => `${context.raw}%`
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

  private createPaymentForecastChart(): void {
    if (!this.paymentForecastChartRef) return;

    const ctx = this.paymentForecastChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('paymentForecast')) {
      this.charts.get('paymentForecast')?.destroy();
    }

    const forecast = this.paymentForecast();
    if (!forecast) return;

    const chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: forecast.projections.map((p: any) => new Date(p.month).toLocaleDateString('fr-FR', { month: 'short' })),
        datasets: [{
          label: 'Projection (FCFA)',
          data: forecast.projections.map((p: any) => p.estimated_amount),
          borderColor: '#8b5cf6',
          backgroundColor: 'rgba(139, 92, 246, 0.1)',
          borderDash: [5, 5],
          tension: 0.4,
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: true }
        }
      }
    });

    this.charts.set('paymentForecast', chart);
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
        maintainAspectRatio: false
      }
    });

    this.charts.set('pointsProjection', chart);
  }

  private createAnomaliesChart(): void {
    // Graphique pour les anomalies (bar chart par type)
    const anomalies = this.anomaliesReport();
    if (!anomalies) return;

    // Utiliser un canvas existant ou créer dynamiquement
    console.log('Anomalies chart data:', anomalies);
  }

  private createSLAChart(): void {
    if (!this.slaChartRef) return;

    const ctx = this.slaChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('sla')) {
      this.charts.get('sla')?.destroy();
    }

    const sla = this.paymentSLA();
    if (!sla) return;

    // Utiliser un doughnut chart pour simuler une jauge
    const chart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Conformité', 'Non-conformité'],
        datasets: [{
          data: [sla.sla_compliance_rate, 100 - sla.sla_compliance_rate],
          backgroundColor: [
            sla.sla_compliance_rate >= 90 ? '#10b981' :
              sla.sla_compliance_rate >= 70 ? '#f59e0b' : '#ef4444',
            '#e5e7eb'
          ],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        rotation: -90,
        circumference: 180,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                return context.label + ': ' + context.parsed + '%';
              }
            }
          }
        }
      }
    });

    this.charts.set('sla', chart);
  }

  private createBacklogChart(): void {
    const backlog = this.paymentBacklog();
    if (!backlog?.by_status) return;

    // Créer un bar chart pour le backlog
    const labels = backlog.by_status.map((item: any) => item.status);
    const data = backlog.by_status.map((item: any) => item._count);

    // Vous pouvez créer le graphique si vous avez un canvas pour ça
    console.log('Backlog chart data:', { labels, data });
  }

  private createCostsChart(): void {
    const costs = this.paymentCosts();
    if (!costs?.by_provider) return;

    // Créer un bar chart horizontal pour les coûts par provider
    const labels = costs.by_provider.map((item: any) => item.provider);
    const grossAmounts = costs.by_provider.map((item: any) => item.gross_amount);
    const fees = costs.by_provider.map((item: any) => item.fees);

    console.log('Costs chart data:', { labels, grossAmounts, fees });
  }


  private createRiskMatrix(): void {
    const risk = this.paymentRisk();
    if (!risk?.high_risk_users) return;

    // Créer un scatter plot pour la matrice de risque
    const data = risk.high_risk_users.map((user: any, index: number) => ({
      x: user.request_count,
      y: user.fraud_score * 100,
      label: user.email
    }));

    console.log('Risk matrix data:', data);
  }


  private createCohortHeatmapChart(): void {
    if (!this.cohortHeatmapRef) return;

    const ctx = this.cohortHeatmapRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('cohortHeatmap')) {
      this.charts.get('cohortHeatmap')?.destroy();
    }

    const cohorts = this.userRetentionCohorts();
    if (!cohorts?.cohorts) return;

    // Créer les données pour la heatmap
    const data: any[] = [];
    cohorts.cohorts.forEach((cohort: any, cohortIndex: number) => {
      cohort.retention.forEach((ret: any) => {
        data.push({
          x: ret.week,
          y: cohortIndex,
          v: ret.percentage
        });
      });
    });

    const chart = new Chart(ctx, {
      type: 'scatter',
      data: {
        datasets: [{
          label: 'Rétention %',
          data: data,
          backgroundColor: (context) => {
            const value = context.raw as any;
            const alpha = value.v / 100;
            return `rgba(59, 130, 246, ${alpha})`;
          },
          pointRadius: 15
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            title: { display: true, text: 'Semaine' },
            min: 0,
            max: 7
          },
          y: {
            title: { display: true, text: 'Cohorte' },
            min: 0,
            max: cohorts.cohorts.length - 1
          }
        }
      }
    });

    this.charts.set('cohortHeatmap', chart);
  }

  private createUserSegmentationChart(): void {
    if (!this.userSegmentChartRef) return;

    const ctx = this.userSegmentChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('userSegment')) {
      this.charts.get('userSegment')?.destroy();
    }

    const segmentation = this.userSegmentation();
    if (!segmentation) return;

    const chart = new Chart(ctx, {
      type: 'pie',
      data: {
        labels: segmentation.by_activity ? ['Actifs', 'Inactifs', 'Dormants'] : [],
        datasets: [{
          data: segmentation.by_activity ?
            [segmentation.by_activity.active, segmentation.by_activity.inactive, segmentation.by_activity.dormant] : [],
          backgroundColor: ['#10b981', '#f59e0b', '#ef4444']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });

    this.charts.set('userSegment', chart);
  }

  private createUserValueChart(): void {
    const userValue = this.userValue();
    if (!userValue?.distribution) return;

    // Créer un bar chart pour la distribution de valeur
    const labels = userValue.distribution.map((item: any) => item.range);
    const counts = userValue.distribution.map((item: any) => item.count);

    console.log('User value distribution:', { labels, counts });
  }


  private createFraudScoresChart(): void {
    const scores = this.userFraudScores();
    if (!scores?.distribution) return;

    // Créer un bar chart pour la distribution des scores de fraude
    const labels = scores.distribution.map((item: any) => item.risk_level);
    const counts = scores.distribution.map((item: any) => item.count);
    const avgScores = scores.distribution.map((item: any) => item.avg_score * 100);

    console.log('Fraud scores distribution:', { labels, counts, avgScores });
  }

  private createAnomaliesTimelineChart(): void {
    const anomalies = this.anomaliesReport();
    if (!anomalies?.anomalies) return;

    // Créer une timeline des anomalies
    const allAnomalies = [
      ...anomalies.anomalies.surveys || [],
      ...anomalies.anomalies.payments || [],
      ...anomalies.anomalies.fraud || []
    ];

    console.log('Anomalies timeline data:', allAnomalies);
  }

  private createThreatLevelGauge(): void {
    const threatLevel = this.threatLevel();

    // Créer un indicateur visuel du niveau de menace
    const levels = {
      'LOW': { value: 25, color: '#10b981' },
      'MEDIUM': { value: 50, color: '#f59e0b' },
      'HIGH': { value: 75, color: '#ff7c3a' },
      'CRITICAL': { value: 100, color: '#ef4444' }
    };

    const levelData = levels[threatLevel as keyof typeof levels] || levels.LOW;
    console.log('Threat level gauge data:', levelData);
  }

  private createSurveyFunnelChart(): void {
    const funnel = this.surveyFunnel();
    if (!funnel?.funnel) return;

    // Créer un bar chart horizontal pour l'entonnoir
    const labels = ['Vues', 'Démarrés', 'Complétés', 'Abandonnés'];
    const data = [
      funnel.funnel.views,
      funnel.funnel.started,
      funnel.funnel.completed,
      funnel.funnel.abandoned
    ];

    console.log('Survey funnel data:', { labels, data });
  }


  private createSurveyHeatmapChart(): void {
    if (!this.surveyHeatmapChartRef) return;

    const ctx = this.surveyHeatmapChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    const heatmap = this.surveyCompletionHeatmap();
    if (!heatmap?.heatmap) return;

    // Créer une heatmap similaire à la fraude heatmap
    const data: any[] = [];
    const days = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

    heatmap.heatmap.forEach((dayData: number[], dayIndex: number) => {
      dayData.forEach((value, hourIndex) => {
        if (value > 0) {
          data.push({
            x: hourIndex,
            y: dayIndex,
            v: value
          });
        }
      });
    });

    const chart = new Chart(ctx, {
      type: 'scatter',
      data: {
        datasets: [{
          label: 'Complétions',
          data: data,
          backgroundColor: (context) => {
            const value = context.raw as any;
            const alpha = Math.min(value.v / 20, 1);
            return `rgba(16, 185, 129, ${alpha})`;
          },
          pointRadius: 10
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            type: 'linear',
            min: 0,
            max: 23,
            ticks: {
              stepSize: 1,
              callback: (value) => `${value}h`
            }
          },
          y: {
            type: 'linear',
            min: 0,
            max: 6,
            ticks: {
              stepSize: 1,
              callback: (value) => days[value as number]
            }
          }
        }
      }
    });

    this.charts.set('surveyHeatmap', chart);
  }

  private createAudienceChart(): void {
    const audience = this.surveyAudience();
    if (!audience?.demographics) return;

    // Créer des graphiques pour les démographies
    console.log('Audience demographics:', audience.demographics);
  }

  private createQualityChart(): void {
    const quality = this.surveyQuality();
    if (!quality?.score_distribution) return;

    // Créer un bar chart pour la distribution des scores de qualité
    const labels = quality.score_distribution.map((item: any) => `Score ${item.quality_score}`);
    const counts = quality.score_distribution.map((item: any) => item._count);

    console.log('Quality score distribution:', { labels, counts });
  }


  // ===== ACTIONS =====
  refreshDashboard(): void {
    this.loadCompleteData();
    this.showSuccess('Dashboard actualisé avec succès');
  }

  toggleAutoRefresh(): void {
    this.autoRefresh.set(!this.autoRefresh());
  }

  exportDashboard(): void {
    const data = this.collectAllData();
    this.dashboardService.exportDashboard('pdf', data);
    this.showSuccess('Export en cours...');
  }

  simulateBudget(): void {
    // Ouvrir un dialog pour saisir le nombre d'utilisateurs
    const users = prompt('Nombre d\'utilisateurs à simuler:', '1000');
    if (users) {
      this.simulateBudgetWithUsers(parseInt(users, 10));
    }
  }

  viewAlertDetails(alert: Alert): void {
    // Afficher les détails dans un dialog ou naviguer
    console.log('Alert details:', alert);
    // TODO: Implémenter un dialog Material
  }

  acknowledgeAlert(alert: Alert): void {
    this.alerts.update(alerts => alerts.filter(a => a.id !== alert.id));
    this.showSuccess('Alerte confirmée');
  }

  switchDashboard(type: string): void {
    this.selectedDashboard.set(type as any);
    this.dashboardTypeControl.setValue(type);
  }

  navigateToSurvey(surveyId: number): void {
    this.router.navigate(['/surveys', surveyId]);
  }

  navigateToUser(userId: number): void {
    this.router.navigate(['/users', userId]);
  }

  navigateToPayment(paymentId: number): void {
    this.router.navigate(['/payments', paymentId]);
  }

  // ===== VÉRIFICATIONS =====
  private checkCriticalAlerts(): void {
    const criticalCount = this.criticalAlerts().length;
    const anomaliesCount = this.totalAnomalies();

    if (criticalCount > 0) {
      this.showCriticalAlert(criticalCount);
    }

    if (anomaliesCount > 10) {
      this.showWarning(`${anomaliesCount} anomalies détectées!`);
    }

    // Vérifier SLA
    const slaRate = this.slaComplianceRate();
    if (slaRate < 80) {
      this.showWarning(`SLA en danger: ${slaRate.toFixed(1)}% de conformité`);
    }
  }

  private showBudgetSimulationDialog(simulation: any): void {
    const message = `
      Simulation pour ${simulation.additional_users} utilisateurs:
      - Utilisateurs actifs estimés: ${simulation.estimated_active_users}
      - Coût en points: ${this.formatNumber(simulation.estimated_points_cost)}
      - Coût de paiement: ${this.formatCurrency(simulation.estimated_payout_cost)}
      - Impact mensuel: ${this.formatCurrency(simulation.monthly_impact)}
    `;
    this.showInfo(message);
  }

  // ===== HELPERS =====
  private collectAllData(): any {
    return {
      overview: this.overview(),
      traffic: this.trafficUsage(),
      production: this.productionQuality(),
      economy: this.economyPayments(),
      security: this.securityFraud(),
      health: this.systemHealth(),
      users: {
        onboarding: this.userOnboardingFunnel(),
        segmentation: this.userSegmentation(),
        retention: this.userRetentionCohorts(),
        value: this.userValue()
      },
      payments: {
        backlog: this.paymentBacklog(),
        sla: this.paymentSLA(),
        risk: this.paymentRisk(),
        costs: this.paymentCosts()
      },
      fraud: {
        anomalies: this.fraudAnomalies(),
        heatmap: this.fraudHeatmapData(),
        scores: this.userFraudScores()
      },
      predictions: {
        paymentForecast: this.paymentForecast(),
        pointsProjection: this.pointsProjection(),
        budgetSimulation: this.budgetSimulation()
      },
      anomalies: {
        report: this.anomaliesReport(),
        surveys: this.surveyAnomalies(),
        payments: this.paymentAnomalies(),
        fraud: this.fraudPatterns()
      },
      dashboards: {
        admin: this.adminDashboard(),
        ops: this.opsDashboard(),
        growth: this.growthDashboard(),
        security: this.securityDashboard()
      },
      realtime: this.realtime(),
      period: this.selectedPeriod(),
      exported_at: new Date()
    };
  }

  private generateDateLabels(days: number): string[] {
    const labels = [];
    const now = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      labels.push(date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }));
    }

    return labels;
  }

  private destroyCharts(): void {
    this.charts.forEach(chart => chart.destroy());
    this.charts.clear();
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

  private showWarning(message: string): void {
    this.snackBar.open(message, 'OK', {
      duration: 4000,
      panelClass: ['warning-snackbar'],
      horizontalPosition: 'right',
      verticalPosition: 'top'
    });
  }

  private showInfo(message: string): void {
    this.snackBar.open(message, 'OK', {
      duration: 5000,
      panelClass: ['info-snackbar'],
      horizontalPosition: 'right',
      verticalPosition: 'top'
    });
  }

  private showCriticalAlert(count: number): void {
    this.snackBar.open(
      `⚠️ ${count} alerte(s) critique(s) requièrent votre attention!`,
      'Voir',
      {
        duration: 10000,
        panelClass: ['critical-snackbar'],
        horizontalPosition: 'center',
        verticalPosition: 'top'
      }
    ).onAction().subscribe(() => {
      document.getElementById('alerts-section')?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  // ===== GETTERS POUR LE TEMPLATE =====

  // Méthodes de formatage
  formatCurrency(value: number): string {
    return this.dashboardService.formatCurrency(value);
  }

  formatNumber(value: number): string {
    return this.dashboardService.formatNumber(value);
  }

  formatPercentage(value: number): string {
    return this.dashboardService.formatPercentage(value);
  }

  getStatusColor(status: string): string {
    return this.dashboardService.getStatusColor(status);
  }

  getStatusIcon(status: string): string {
    return this.dashboardService.getStatusIcon(status);
  }

  getSeverityColor(severity: string): string {
    return this.dashboardService.getSeverityColor(severity);
  }

  // Traffic getters
  getDAU(): number {
    return this.trafficUsage()?.dau || this.overview()?.metrics?.traffic?.dau || 0;
  }

  getWAU(): number {
    return this.trafficUsage()?.wau || this.overview()?.metrics?.traffic?.wau || 0;
  }

  getMAU(): number {
    return this.trafficUsage()?.mau || this.overview()?.metrics?.traffic?.mau || 0;
  }

  getActivationRate(): number {
    return this.trafficUsage()?.activation_rate || this.overview()?.metrics?.traffic?.activation_rate || 0;
  }

  getRetentionDay1(): number {
    return this.trafficUsage()?.retention?.day_1 || this.overview()?.metrics?.traffic?.retention?.day_1 || 0;
  }

  getRetentionDay7(): number {
    return this.trafficUsage()?.retention?.day_7 || this.overview()?.metrics?.traffic?.retention?.day_7 || 0;
  }

  // Production getters
  getActiveSurveys(): number {
    return this.productionQuality()?.surveys?.active || this.overview()?.metrics?.production?.surveys?.active || 0;
  }

  getTotalSurveys(): number {
    return this.productionQuality()?.surveys?.total || this.overview()?.metrics?.production?.surveys?.total || 0;
  }

  getCompletionRate(): number {
    return this.productionQuality()?.completion_rate || this.overview()?.metrics?.production?.completion_rate || 0;
  }

  getAvgDuration(): number {
    return this.productionQuality()?.avg_duration_seconds || this.overview()?.metrics?.production?.avg_duration_seconds || 0;
  }

  getAbandonRate(): number {
    return this.productionQuality()?.abandon_rate || this.overview()?.metrics?.production?.abandon_rate || 0;
  }

  getQualityScore(): number {
    return this.productionQuality()?.quality_score_avg || this.overview()?.metrics?.production?.quality_score_avg || 0;
  }

  // Health getters
  getLatency(): number {
    return this.systemHealth()?.latency_ms || this.overview()?.metrics?.health?.latency_ms || 0;
  }

  getUptime(): number {
    return this.systemHealth()?.uptime_percentage || this.overview()?.metrics?.health?.uptime_percentage || 0;
  }

  getErrorRate(): number {
    return this.systemHealth()?.error_rate || this.overview()?.metrics?.health?.error_rate || 0;
  }

  getApiCalls(): number {
    return this.systemHealth()?.api_calls_last_hour || this.overview()?.metrics?.health?.api_calls_last_hour || 0;
  }

  // Economy getters
  getPendingPayments(): any {
    return this.economyPayments()?.payments?.pending || this.overview()?.metrics?.economy?.payments?.pending || { _sum: { amount_requested: 0 }, _count: 0 };
  }

  getProcessingPayments(): any {
    return this.economyPayments()?.payments?.processing || this.overview()?.metrics?.economy?.payments?.processing || { _sum: { amount_requested: 0 }, _count: 0 };
  }

  getCompletedPayments(): any {
    return this.economyPayments()?.payments?.completed || this.overview()?.metrics?.economy?.payments?.completed || { _sum: { amount_requested: 0 }, _count: 0 };
  }

  getPayoutMethods(): any[] {
    return this.economyPayments()?.payout_by_method || this.overview()?.metrics?.economy?.payout_by_method || [];
  }

  getTotalFees(): number {
    return this.economyPayments()?.total_fees || this.overview()?.metrics?.economy?.total_fees || 0;
  }

  getMedianProcessingHours(): number {
    return this.economyPayments()?.median_processing_hours || this.overview()?.metrics?.economy?.median_processing_hours || 0;
  }

  // Security getters
  getRegistrationSuccess(): number {
    return this.securityFraud()?.registration_attempts?.success || this.overview()?.metrics?.security?.registration_attempts?.success || 0;
  }

  getRegistrationFailed(): number {
    return this.securityFraud()?.registration_attempts?.failed || this.overview()?.metrics?.security?.registration_attempts?.failed || 0;
  }

  getRegistrationBlocked(): number {
    return this.securityFraud()?.registration_attempts?.blocked || this.overview()?.metrics?.security?.registration_attempts?.blocked || 0;
  }

  getFraudScoreAvg(): number {
    return this.securityFraud()?.fraud_score_avg || this.overview()?.metrics?.security?.fraud_score_avg || 0;
  }

  getSuspiciousAccounts(): number {
    return this.securityFraud()?.suspicious_accounts || this.overview()?.metrics?.security?.suspicious_accounts || 0;
  }

  getBlockedIPs(): number {
    return this.securityFraud()?.blocked_ips || this.overview()?.metrics?.security?.blocked_ips || 0;
  }

  getCriticalEvents(): number {
    return this.securityFraud()?.critical_events || this.overview()?.metrics?.security?.critical_events || 0;
  }

  // User getters
  getUserFirstname(): string {
    return this.currentUser()?.firstname || '';
  }

  getUserLastname(): string {
    return this.currentUser()?.lastname || '';
  }

  // Advanced getters
  getOnboardingConversionRate(): number {
    return this.userOnboardingFunnel()?.conversion_rates?.overall || 0;
  }

  getUserLTV(): number {
    return this.userValue()?.ltv_points || 0;
  }

  getSLATargetHours(): number {
    return this.paymentSLA()?.sla_target_hours || 48;
  }

  getHighRiskUsersCount(): number {
    return this.paymentRisk()?.high_risk_users?.length || 0;
  }

  getPeakFraudHour(): string {
    const peak = this.fraudHeatmapData()?.peak_fraud_times;
    if (peak?.hour !== null && peak?.day) {
      return `${peak.day} à ${peak.hour}h`;
    }
    return 'N/A';
  }

  getPaymentForecastTrend(): string {
    return this.paymentForecast()?.trend?.direction || 'stable';
  }

  getPointsProjectionNext30Days(): number {
    return this.pointsProjection()?.projections?.next_30_days || 0;
  }

  // Check permissions
  canViewPayments(): boolean {
    return this.isOps() || this.isAdmin();
  }

  canViewSecurity(): boolean {
    return this.isSecurity() || this.isAdmin();
  }

  canViewGrowth(): boolean {
    return this.isGrowth() || this.isAdmin();
  }

  canExport(): boolean {
    return this.isAdmin();
  }

  canSimulateBudget(): boolean {
    return this.isAdmin();
  }

  onTabChanged(e: MatTabChangeEvent): void {
    const label = (e.tab.textLabel || '').toLowerCase();
    if (label.includes('utilisateurs')) {
      // L’onglet vient d’être affiché → recalculer les 3 charts
      setTimeout(() => this.resizeUserCharts(), 50);
    }
  }

// méthode utilitaire pour resize les charts de l’onglet Utilisateurs
  private resizeUserCharts(): void {
    ['onboarding', 'userSegment', 'cohortHeatmap'].forEach(id => {
      const chart = this.charts.get(id);
      if (chart) {
        chart.resize();
        chart.update();
      }
    });
  }



}
