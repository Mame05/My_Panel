// ================================================================
// DASHBOARD COMPONENT COMPLET - VERSION CORRIGÉE - AFRIK SURVEY
// Fichier: projects/admin-app/src/app/features/dashboard/dashboard.component.ts
// ================================================================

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
import { Subject, interval, takeUntil, switchMap, forkJoin, debounceTime, distinctUntilChanged, catchError, of } from 'rxjs';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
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
import { MatTabChangeEvent, MatTabsModule } from '@angular/material/tabs';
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
import { MatDialogModule } from '@angular/material/dialog';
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
export class DashboardComponent implements OnInit, OnDestroy, AfterViewInit {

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

  // ✅ Flags pour synchronisation
  private viewInitialized = signal(false);
  private chartsInitialized = signal(false);

  // Services
  private dashboardService = inject(DashboardService);
  private authService = inject(AuthService);
  private snackBar = inject(MatSnackBar);
  private router = inject(Router);

  // Lifecycle
  private destroy$ = new Subject<void>();
  private charts = new Map<string, Chart>();
  private autoRefreshSubscription?: any;

  // ===== ÉTAT COMPLET AVEC SIGNALS =====

  // État général
  isLoading = signal(true);
  selectedPeriod = signal<'today' | 'week' | 'month' | 'quarter' | 'year'>('today');
  autoRefresh = signal(true);
  refreshInterval = signal(30);
  selectedDashboard = signal<'overview' | 'admin' | 'ops' | 'growth' | 'security'>('overview');

  // 1. OVERVIEW
  overview = signal<OverviewMetrics | null>(null);
  trafficUsage = signal<any>(null);
  productionQuality = signal<any>(null);
  economyPayments = signal<any>(null);
  securityFraud = signal<any>(null);
  systemHealth = signal<any>(null);

  // 2. SURVEYS ANALYTICS
  selectedSurveyId = signal<number | null>(null);
  surveyFunnel = signal<any>(null);
  surveyCompletionHeatmap = signal<any>(null);
  surveyAudience = signal<any>(null);
  surveyQuality = signal<any>(null);

  // 3. USERS ANALYTICS
  userOnboardingFunnel = signal<any>(null);
  userSegmentation = signal<any>(null);
  userRetentionCohorts = signal<any>(null);
  userValue = signal<any>(null);

  // 4. PAYMENTS
  paymentBacklog = signal<any>(null);
  paymentSLA = signal<any>(null);
  paymentRisk = signal<any>(null);
  paymentCosts = signal<any>(null);

  // 5. FRAUD & SECURITY
  fraudAnomalies = signal<any>(null);
  fraudHeatmapData = signal<any>(null);
  userFraudScores = signal<any>(null);

  // 6. TEMPS RÉEL
  realtime = signal<RealtimeMetrics | null>(null);
  alerts = signal<Alert[]>([]);

  // 7. PREDICTIONS
  paymentForecast = signal<any>(null);
  pointsProjection = signal<any>(null);
  budgetSimulation = signal<any>(null);

  // 8. ANOMALIES
  anomaliesReport = signal<any>(null);
  surveyAnomalies = signal<any>(null);
  paymentAnomalies = signal<any>(null);
  fraudPatterns = signal<any>(null);

  // 9. DASHBOARDS SPÉCIALISÉS
  adminDashboard = signal<any>(null);
  opsDashboard = signal<any>(null);
  growthDashboard = signal<any>(null);
  securityDashboard = signal<any>(null);

  // ===== USER INFO =====
  currentUser = computed(() => this.authService.currentUser);
  userRole = computed(() => this.currentUser()?.role?.name || 'User');
  isAdmin = computed(() => this.userRole() === 'Admin');
  isOps = computed(() => ['Operations', 'Admin'].includes(this.userRole()));
  isGrowth = computed(() => ['Growth', 'Marketing', 'Admin'].includes(this.userRole()));
  isSecurity = computed(() => ['Security', 'Admin'].includes(this.userRole()));

  // ===== COMPUTED VALUES =====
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

  // ✅ NOUVEAU : Points détaillés
  totalPointsEarned = computed(() => {
    const economy = this.economyPayments() || this.overview()?.metrics.economy;
    return economy?.points?.total_earned || 0;
  });

  totalPointsAvailable = computed(() => {
    const economy = this.economyPayments() || this.overview()?.metrics.economy;
    return economy?.points?.available || 0;
  });

  totalPointsWithdrawn = computed(() => {
    const economy = this.economyPayments() || this.overview()?.metrics.economy;
    return economy?.points?.withdrawn || 0;
  });



// ✅ MODIFIER le computed existant totalPointsLiability
  totalPointsLiability = computed(() => {
    const economy = this.economyPayments() || this.overview()?.metrics.economy;
    return economy?.points?.liability || 0;  // ✅ Changé : .points.liability au lieu de .points_liability
  });


  activeUsersPercentage = computed(() => {
    const traffic = this.trafficUsage() || this.overview()?.metrics.traffic;
    if (!traffic || traffic.mau === 0) return 0;
    return (traffic.dau / traffic.mau) * 100;
  });

  slaComplianceRate = computed(() => {
    const sla = this.paymentSLA();
    return sla?.sla_compliance_rate || 0;
  });

  threatLevel = computed(() => {
    const security = this.securityDashboard();
    return security?.threat_level || 'LOW';
  });

  // ===== FORM CONTROLS =====
  periodControl = new FormControl<'today' | 'week' | 'month' | 'quarter' | 'year'>('today');
  dashboardTypeControl = new FormControl<string>('overview');

  // ===== CONSTRUCTOR =====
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

  // ===== LIFECYCLE HOOKS =====

  ngOnInit(): void {
    console.log('🚀 Dashboard Init - Role:', this.userRole());

    this.initializeDashboardByRole();
    this.setupListeners();
    this.loadCompleteData();
  }

  ngAfterViewInit(): void {
    this.viewInitialized.set(true);
    console.log('✅ ViewChild initialisés');

    // ✅ Attendre que les données soient chargées
    const checkDataInterval = setInterval(() => {
      if (!this.isLoading()) {
        clearInterval(checkDataInterval);
        console.log('📊 Données chargées, création des graphiques...');

        setTimeout(() => {
          this.initializeAllCharts();
        }, 300);
      }
    }, 100);

    // Timeout de sécurité (15 secondes max)
    setTimeout(() => {
      clearInterval(checkDataInterval);
      if (!this.chartsInitialized()) {
        console.warn('⚠️ Timeout atteint, force l\'initialisation des graphiques');
        this.initializeAllCharts();
      }
    }, 15000);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.destroyCharts();
    this.stopAutoRefresh();
  }

  // ✅ NOUVEAU : Actions supplémentaires
  showPointsBreakdown(): void {
    const message = `
📊 Détail des Points :

Total gagné historique : ${this.formatCurrency(this.totalPointsEarned())}
Points retirés (payés) : ${this.formatCurrency(this.totalPointsWithdrawn())}
Points disponibles     : ${this.formatCurrency(this.totalPointsAvailable())}

💰 Dette envers utilisateurs : ${this.formatCurrency(this.totalPointsLiability())}

📈 Ratio de retrait : ${Math.round((this.totalPointsWithdrawn() / this.totalPointsEarned()) * 100)}%
  `;

    this.showInfo(message.trim());
  }

  viewBreachedPayments(): void {
    const breached = this.getSLABreachedCount();
    if (breached === 0) {
      this.showInfo('Aucun paiement en retard actuellement 🎉');
      return;
    }

    // Naviguer vers la liste des paiements en retard
    this.router.navigate(['/payments'], {
      queryParams: { filter: 'breached_sla' }
    });
  }

  // ===== INITIALISATION =====

  private initializeDashboardByRole(): void {
    const role = this.userRole();
    console.log('🎭 Init dashboard pour rôle:', role);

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
          console.log('📅 Période changée:', period);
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
          console.log('📊 Dashboard type changé:', type);
          this.selectedDashboard.set(type as any);
        }
      });
  }

  // ✅ NOUVELLE MÉTHODE : Initialisation unique des graphiques
  private initializeAllCharts(): void {
    if (this.chartsInitialized()) {
      console.log('⏭️  Graphiques déjà initialisés, skip');
      return;
    }

    console.log('🎨 Initialisation de tous les graphiques...');

    try {
      this.updateAllCharts();
      this.chartsInitialized.set(true);
      console.log('✅ Graphiques créés avec succès');
    } catch (error) {
      console.error('❌ Erreur lors de la création des graphiques:', error);
    }
  }

  // ===== CHARGEMENT DES DONNÉES =====

  loadCompleteData(): void {
    this.isLoading.set(true);
    const period = this.selectedPeriod();

    console.log('📊 Chargement complet des données pour période:', period);

    // VAGUE 1 : Overview
    forkJoin({
      overview: this.dashboardService.getOverview(period).pipe(catchError(err => {
        console.error('❌ Error loading overview:', err);
        return of(null);
      })),
      traffic: this.dashboardService.getTrafficUsage(period).pipe(catchError(() => of(null))),
      production: this.dashboardService.getProductionQuality(period).pipe(catchError(() => of(null))),
      economy: this.dashboardService.getEconomyPayments(period).pipe(catchError(() => of(null))),
      security: this.dashboardService.getSecurityFraud(period).pipe(catchError(() => of(null))),
      health: this.dashboardService.getSystemHealth().pipe(catchError(() => of(null))),
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (wave1) => {
          console.log('✅ Vague 1 chargée (Overview)');

          this.overview.set(wave1.overview);
          this.trafficUsage.set(wave1.traffic);
          this.productionQuality.set(wave1.production);
          this.economyPayments.set(wave1.economy);
          this.securityFraud.set(wave1.security);
          this.systemHealth.set(wave1.health);

          this.loadWave2();
        },
        error: (error) => {
          console.error('❌ Erreur Vague 1:', error);
          this.isLoading.set(false);
          this.showError('Erreur lors du chargement des données principales');
        }
      });
  }

  private loadWave2(): void {
    forkJoin({
      onboarding: this.dashboardService.getUserOnboardingFunnel().pipe(catchError(() => of(null))),
      segmentation: this.dashboardService.getUserSegmentation().pipe(catchError(() => of(null))),
      retention: this.dashboardService.getUserRetentionCohorts().pipe(catchError(() => of(null))),
      userValue: this.dashboardService.getUserValue().pipe(catchError(() => of(null))),
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (wave2) => {
          console.log('✅ Vague 2 chargée (Users)');

          this.userOnboardingFunnel.set(wave2.onboarding);
          this.userSegmentation.set(wave2.segmentation);
          this.userRetentionCohorts.set(wave2.retention);
          this.userValue.set(wave2.userValue);

          this.loadWave3();
        },
        error: (error) => {
          console.error('❌ Erreur Vague 2:', error);
          this.loadWave3();
        }
      });
  }

  private loadWave3(): void {
    forkJoin({
      backlog: this.dashboardService.getPaymentBacklog().pipe(catchError(() => of(null))),
      sla: this.dashboardService.getPaymentSLA().pipe(catchError(() => of(null))),
      risk: this.dashboardService.getPaymentRisk().pipe(catchError(() => of(null))),
      costs: this.dashboardService.getPaymentCosts().pipe(catchError(() => of(null))),
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (wave3) => {
          console.log('✅ Vague 3 chargée (Payments)');

          this.paymentBacklog.set(wave3.backlog);
          this.paymentSLA.set(wave3.sla);
          this.paymentRisk.set(wave3.risk);
          this.paymentCosts.set(wave3.costs);

          this.loadWave4();
        },
        error: (error) => {
          console.error('❌ Erreur Vague 3:', error);
          this.loadWave4();
        }
      });
  }

  private loadWave4(): void {
    forkJoin({
      fraudAnomalies: this.dashboardService.getFraudAnomalies().pipe(catchError(() => of(null))),
      fraudHeatmap: this.dashboardService.getFraudHeatmap().pipe(catchError(() => of(null))),
      fraudScores: this.dashboardService.getUserFraudScores().pipe(catchError(() => of(null))),
      realtime: this.dashboardService.getRealtimeMetrics().pipe(catchError(() => of(null))),
      paymentForecast: this.dashboardService.getPaymentForecast(6).pipe(catchError(() => of(null))),
      pointsProjection: this.dashboardService.getPointsProjection().pipe(catchError(() => of(null))),
      anomalies: this.dashboardService.detectAnomalies().pipe(catchError(() => of(null))),
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (wave4) => {
          console.log('✅ Vague 4 chargée (Security & Predictions)');

          this.fraudAnomalies.set(wave4.fraudAnomalies);
          this.fraudHeatmapData.set(wave4.fraudHeatmap);
          this.userFraudScores.set(wave4.fraudScores);
          this.realtime.set(wave4.realtime);
          this.alerts.set(wave4.realtime?.alerts || []);
          this.paymentForecast.set(wave4.paymentForecast);
          this.pointsProjection.set(wave4.pointsProjection);
          this.anomaliesReport.set(wave4.anomalies);

          this.isLoading.set(false);

          console.log('🎉 Toutes les données chargées!');

          this.checkCriticalAlerts();
        },
        error: (error) => {
          console.error('❌ Erreur Vague 4:', error);
          this.isLoading.set(false);
        }
      });
  }

  // ===== CHARGEMENT PAR TYPE DE DASHBOARD =====

  private loadDashboardByType(type: string): void {
    console.log('🔄 loadDashboardByType:', type);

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

  simulateBudget(): void {
    const users = prompt('Nombre d\'utilisateurs à simuler:', '1000');
    if (users) {
      this.simulateBudgetWithUsers(parseInt(users, 10));
    }
  }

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

  // ===== AUTO-REFRESH =====

  private startAutoRefresh(): void {
    console.log('⏱️  Auto-refresh activé:', this.refreshInterval(), 's');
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

  // ===== CRÉATION DES GRAPHIQUES =====

  private updateAllCharts(): void {
    console.log('📈 updateAllCharts() appelé');

    if (!this.viewInitialized()) {
      console.warn('⚠️ ViewChild pas encore prêts, skip');
      return;
    }

    this.updateOverviewCharts();
    this.updateUserCharts();
    this.updatePaymentCharts();
    this.updateSecurityCharts();
  }

  private updateOverviewCharts(): void {
    console.log('📊 Mise à jour graphiques Overview');
    this.createRevenueChart();
    this.createUserGrowthChart();
    this.createSurveyChart();
    this.createRetentionChart();
  }

  private updateAdminCharts(): void {
    this.updateOverviewCharts();
    this.createPaymentForecastChart();
    this.createPointsProjectionChart();
  }

  private updateOpsCharts(): void {
    this.createSLAChart();
    this.createPaymentForecastChart();
  }

  private updateGrowthCharts(): void {
    this.createOnboardingFunnelChart();
    this.createCohortHeatmapChart();
    this.createUserSegmentationChart();
  }

  private updateSecurityCharts(): void {
    this.createFraudHeatmapChart();
  }

  private updateUserCharts(): void {
    console.log('👥 Mise à jour graphiques Users');
    this.createOnboardingFunnelChart();
    this.createUserSegmentationChart();
    this.createCohortHeatmapChart();
  }

  private updatePaymentCharts(): void {
    console.log('💰 Mise à jour graphiques Payments');
    this.createSLAChart();
    this.createPaymentForecastChart();
  }

  private updateSurveyCharts(): void {
    this.createSurveyHeatmapChart();
  }

  // ===== GRAPHIQUES INDIVIDUELS =====

  private createRevenueChart(): void {
    if (!this.revenueChartRef) {
      console.warn('❌ revenueChartRef pas disponible');
      return;
    }

    const ctx = this.revenueChartRef.nativeElement.getContext('2d');
    if (!ctx) {
      console.warn('❌ Impossible d\'obtenir le context 2d pour revenue chart');
      return;
    }

    if (this.charts.has('revenue')) {
      this.charts.get('revenue')?.destroy();
    }

    const costs = this.paymentCosts();
    if (!costs?.trend) {
      console.warn('⚠️ Pas de données paymentCosts pour revenue chart');
      return;
    }

    console.log('✅ Création revenue chart avec', costs.trend.length, 'points');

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

  private createUserGrowthChart(): void {
    if (!this.userGrowthChartRef) {
      console.warn('❌ userGrowthChartRef pas disponible');
      return;
    }

    const ctx = this.userGrowthChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('userGrowth')) {
      this.charts.get('userGrowth')?.destroy();
    }

    const traffic = this.trafficUsage() || this.overview()?.metrics.traffic;
    if (!traffic) {
      console.warn('⚠️ Pas de données traffic pour user growth chart');
      return;
    }

    console.log('✅ Création user growth chart');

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
    if (!this.surveyChartRef) {
      console.warn('❌ surveyChartRef pas disponible');
      return;
    }

    const ctx = this.surveyChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('survey')) {
      this.charts.get('survey')?.destroy();
    }

    const production = this.productionQuality() || this.overview()?.metrics.production;
    if (!production?.surveys) {
      console.warn('⚠️ Pas de données production pour survey chart');
      return;
    }

    console.log('✅ Création survey chart');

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
    if (!this.retentionChartRef) {
      console.warn('❌ retentionChartRef pas disponible');
      return;
    }

    const ctx = this.retentionChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('retention')) {
      this.charts.get('retention')?.destroy();
    }

    const traffic = this.trafficUsage() || this.overview()?.metrics.traffic;
    if (!traffic?.retention) {
      console.warn('⚠️ Pas de données retention');
      return;
    }

    console.log('✅ Création retention chart');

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

  private createOnboardingFunnelChart(): void {
    if (!this.onboardingFunnelRef) {
      console.warn('❌ onboardingFunnelRef pas disponible');
      return;
    }

    const ctx = this.onboardingFunnelRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('onboarding')) {
      this.charts.get('onboarding')?.destroy();
    }

    const funnel = this.userOnboardingFunnel();
    if (!funnel) {
      console.warn('⚠️ Pas de données onboarding funnel');
      return;
    }

    console.log('✅ Création onboarding funnel chart');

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

  private createUserSegmentationChart(): void {
    if (!this.userSegmentChartRef) {
      console.warn('❌ userSegmentChartRef pas disponible');
      return;
    }

    const ctx = this.userSegmentChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('userSegment')) {
      this.charts.get('userSegment')?.destroy();
    }

    const segmentation = this.userSegmentation();
    if (!segmentation?.by_activity) {
      console.warn('⚠️ Pas de données segmentation');
      return;
    }

    console.log('✅ Création user segmentation chart');

    const chart = new Chart(ctx, {
      type: 'pie',
      data: {
        labels: ['Actifs', 'Inactifs', 'Dormants'],
        datasets: [{
          data: [
            segmentation.by_activity.active,
            segmentation.by_activity.inactive,
            segmentation.by_activity.dormant
          ],
          backgroundColor: ['#10b981', '#f59e0b', '#ef4444']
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

    this.charts.set('userSegment', chart);
  }

  private createCohortHeatmapChart(): void {
    if (!this.cohortHeatmapRef) {
      console.warn('❌ cohortHeatmapRef pas disponible');
      return;
    }

    const ctx = this.cohortHeatmapRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('cohortHeatmap')) {
      this.charts.get('cohortHeatmap')?.destroy();
    }

    const cohorts = this.userRetentionCohorts();
    if (!cohorts?.cohorts) {
      console.warn('⚠️ Pas de données cohorts');
      return;
    }

    console.log('✅ Création cohort heatmap chart');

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

  private createSLAChart(): void {
    if (!this.slaChartRef) {
      console.warn('❌ slaChartRef pas disponible');
      return;
    }

    const ctx = this.slaChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('sla')) {
      this.charts.get('sla')?.destroy();
    }

    const sla = this.paymentSLA();
    if (!sla) {
      console.warn('⚠️ Pas de données SLA');
      return;
    }

    console.log('✅ Création SLA chart');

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

  private createPaymentForecastChart(): void {
    if (!this.paymentForecastChartRef) {
      console.warn('❌ paymentForecastChartRef pas disponible');
      return;
    }

    const ctx = this.paymentForecastChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('paymentForecast')) {
      this.charts.get('paymentForecast')?.destroy();
    }

    const forecast = this.paymentForecast();
    if (!forecast?.projections) {
      console.warn('⚠️ Pas de données payment forecast');
      return;
    }

    console.log('✅ Création payment forecast chart');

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
    if (!this.pointsProjectionChartRef) {
      console.warn('❌ pointsProjectionChartRef pas disponible');
      return;
    }

    const ctx = this.pointsProjectionChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('pointsProjection')) {
      this.charts.get('pointsProjection')?.destroy();
    }

    const projection = this.pointsProjection();
    if (!projection?.projections) {
      console.warn('⚠️ Pas de données points projection');
      return;
    }

    console.log('✅ Création points projection chart');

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

  private createFraudHeatmapChart(): void {
    if (!this.fraudHeatmapRef) {
      console.warn('❌ fraudHeatmapRef pas disponible');
      return;
    }

    const ctx = this.fraudHeatmapRef.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.charts.has('fraudHeatmap')) {
      this.charts.get('fraudHeatmap')?.destroy();
    }

    const heatmapData = this.fraudHeatmapData();
    if (!heatmapData?.blocked_attempts_heatmap) {
      console.warn('⚠️ Pas de données fraud heatmap');
      return;
    }

    console.log('✅ Création fraud heatmap chart');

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

  private createSurveyHeatmapChart(): void {
    if (!this.surveyHeatmapChartRef) {
      console.warn('❌ surveyHeatmapChartRef pas disponible');
      return;
    }

    const ctx = this.surveyHeatmapChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    const heatmap = this.surveyCompletionHeatmap();
    if (!heatmap?.heatmap) {
      console.warn('⚠️ Pas de données survey heatmap');
      return;
    }

    console.log('✅ Création survey heatmap chart');

    if (this.charts.has('surveyHeatmap')) {
      this.charts.get('surveyHeatmap')?.destroy();
    }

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

  private destroyCharts(): void {
    this.charts.forEach(chart => chart.destroy());
    this.charts.clear();
    this.chartsInitialized.set(false);
  }

  // ===== GESTION DES ONGLETS =====

  onTabChanged(event: MatTabChangeEvent): void {
    console.log('🔄 Onglet changé:', event.tab.textLabel);

    const label = (event.tab.textLabel || '').toLowerCase();

    setTimeout(() => {
      if (label.includes('utilisateurs')) {
        this.resizeUserCharts();
      } else if (label.includes('paiements')) {
        this.resizePaymentCharts();
      } else if (label.includes('sécurité')) {
        this.resizeSecurityCharts();
      }
    }, 50);
  }

  private resizeUserCharts(): void {
    ['onboarding', 'userSegment', 'cohortHeatmap'].forEach(id => {
      const chart = this.charts.get(id);
      if (chart) {
        chart.resize();
        chart.update('none');
      }
    });
  }

  private resizePaymentCharts(): void {
    ['sla', 'paymentForecast'].forEach(id => {
      const chart = this.charts.get(id);
      if (chart) {
        chart.resize();
        chart.update('none');
      }
    });
  }

  private resizeSecurityCharts(): void {
    const chart = this.charts.get('fraudHeatmap');
    if (chart) {
      chart.resize();
      chart.update('none');
    }
  }

  // ===== ACTIONS =====

  refreshDashboard(): void {
    console.log('🔄 Refresh manuel du dashboard');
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

  viewAlertDetails(alert: Alert): void {
    console.log('Alert details:', alert);
  }

  acknowledgeAlert(alert: Alert): void {
    this.alerts.update(alerts => alerts.filter(a => a.id !== alert.id));
    this.showSuccess('Alerte confirmée');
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

    const slaRate = this.slaComplianceRate();
    if (slaRate < 80) {
      this.showWarning(`SLA en danger: ${slaRate.toFixed(1)}% de conformité`);
    }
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

  // ✅ NOUVEAU : Getters pour sondages par statut
  getDraftSurveys(): number {
    return this.productionQuality()?.surveys?.draft || 0;
  }

  getPausedSurveys(): number {
    return this.productionQuality()?.surveys?.paused || 0;
  }

  getCompletedSurveys(): number {
    return this.productionQuality()?.surveys?.completed || 0;
  }

  getArchivedSurveys(): number {
    return this.productionQuality()?.surveys?.archived || 0;
  }

// ✅ NOUVEAU : Getters pour réponses
  getCompletedResponses(): number {
    return this.productionQuality()?.responses?.completed || 0;
  }

  getStartedResponses(): number {
    return this.productionQuality()?.responses?.started || 0;
  }

  getAbandonedResponses(): number {
    return this.productionQuality()?.responses?.abandoned || 0;
  }

  getInProgressResponses(): number {
    return this.productionQuality()?.responses?.in_progress || 0;
  }

// ✅ NOUVEAU : Helper pour formater la durée
  formatDuration(seconds: number): string {
    if (!seconds || seconds === 0) return '0s';
    if (seconds < 60) return `${seconds}s`;

    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;

    if (secs === 0) return `${minutes}min`;
    return `${minutes}min ${secs}s`;
  }

  // Health getters
  getLatency(): number {
    return this.systemHealth()?.latency_ms || this.overview()?.metrics?.health?.latency_ms || 0;
  }

  getUptime(): number {
    return this.systemHealth()?.uptime_percentage || this.overview()?.metrics?.health?.uptime_percentage || 0;
  }

  getApiCalls(): number {
    return this.systemHealth()?.api_calls_last_hour || this.overview()?.metrics?.health?.api_calls_last_hour || 0;
  }

  // Economy getters
  getPendingPayments(): any {
    return this.economyPayments()?.payments?.pending || this.overview()?.metrics?.economy?.payments?.pending || { _sum: { amount_requested: 0 }, _count: 0 };
  }

  // Security getters
  getCriticalEvents(): number {
    return this.securityFraud()?.critical_events || this.overview()?.metrics?.security?.critical_events || 0;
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

  // ✅ NOUVEAU : Getters pour SLA
  getSLAChipColor(): 'primary' | 'accent' | 'warn' {
    const rate = this.slaComplianceRate();
    if (rate >= 90) return 'primary';  // Vert
    if (rate >= 70) return 'accent';   // Orange
    return 'warn';                      // Rouge
  }

  getSLACompliantCount(): number {
    const sla = this.paymentSLA();
    return sla?.within_sla || 0;
  }

  getSLABreachedCount(): number {
    const sla = this.paymentSLA();
    return sla?.breached_requests?.length || 0;
  }

  getSLATotalProcessed(): number {
    const sla = this.paymentSLA();
    return sla?.total_processed || 0;
  }

  getSLAMessage(): string {
    const rate = this.slaComplianceRate();
    const breached = this.getSLABreachedCount();

    if (breached > 0) {
      return `⚠️ Attention : ${breached} paiement(s) actuellement en retard. Action requise !`;
    }

    if (rate >= 90) {
      return `✅ Excellent ! Vous respectez le SLA à ${rate.toFixed(1)}%`;
    }

    if (rate >= 70) {
      return `⚠️ SLA acceptable mais perfectible (${rate.toFixed(1)}%). Objectif : >90%`;
    }

    return `🔴 SLA critique (${rate.toFixed(1)}%). Historique : beaucoup de retards. Actuellement : ${breached} paiement(s) en retard`;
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

  getUserFirstname(): string {
    return this.currentUser()?.firstname || '';
  }

  getUserLastname(): string {
    return this.currentUser()?.lastname || '';
  }

  // ✅ Check permissions - MODIFIÉS POUR DEBUG
  canViewPayments(): boolean {
    return true; // Pour debug, autoriser tout le monde
    // return this.isOps() || this.isAdmin(); // À réactiver en prod
  }

  canViewSecurity(): boolean {
    return true; // Pour debug
    // return this.isSecurity() || this.isAdmin(); // À réactiver en prod
  }

  canViewGrowth(): boolean {
    return true; // Pour debug
    // return this.isGrowth() || this.isAdmin(); // À réactiver en prod
  }

  canExport(): boolean {
    return this.isAdmin();
  }

  canSimulateBudget(): boolean {
    return this.isAdmin();
  }
}
