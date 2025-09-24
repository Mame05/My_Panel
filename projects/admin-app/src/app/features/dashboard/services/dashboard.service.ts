// ================================================================
// DASHBOARD SERVICE - FRONTEND ANGULAR
// ================================================================
// Fichier: projects/admin-app/src/app/features/dashboard/services/dashboard.service.ts

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, interval, switchMap, tap, map } from 'rxjs';
import { environment } from '@env/admin';

// ================================================================
// INTERFACES - ALIGNÉES AVEC LE BACKEND
// ================================================================

export interface OverviewMetrics {
  period: string;
  generated_at: Date;
  metrics: {
    traffic: TrafficUsage;
    production: ProductionQuality;
    economy: EconomyPayments;
    security: SecurityFraud;
    health: SystemHealth;
  };
  trends: any;
  alerts: Alert[];
}

export interface TrafficUsage {
  dau: number;
  wau: number;
  mau: number;
  dau_wau_ratio: number;
  wau_mau_ratio: number;
  activation_rate: number;
  retention: {
    day_1: number;
    day_7: number;
  };
  active_sessions: number;
  new_users_today: number;
}

export interface ProductionQuality {
  surveys: {
    active: number;
    draft: number;
    completed: number;
    total: number;
  };
  completion_rate: number;
  avg_duration_seconds: number;
  abandon_rate: number;
  quality_score_avg: number;
  top_surveys: Survey[];
}

export interface EconomyPayments {
  points_liability: number;
  payments: {
    pending: any;
    processing: any;
    completed: any;
  };
  payout_by_method: PayoutMethod[];
  median_processing_hours: number;
  total_fees: number;
}

export interface SecurityFraud {
  registration_attempts: {
    success: number;
    failed: number;
    blocked: number;
  };
  fraud_score_avg: number;
  critical_events: number;
  suspicious_accounts: number;
  blocked_ips: number;
}

export interface SystemHealth {
  api_calls_last_hour: number;
  error_rate: number;
  latency_ms: number;
  uptime_percentage: number;
  delayed_queues: {
    payments: number;
  };
}

export interface Alert {
  id: string;
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  created_at: Date;
}

export interface Survey {
  id: number;
  title: string;
  completion_rate: number;
  current_participants: number;
  max_participants: number;
}

export interface PayoutMethod {
  method: string;
  provider: string;
  count: number;
  amount: number;
  fees: number;
}

export interface SurveyFunnel {
  survey_id: number;
  title: string;
  funnel: {
    views: number;
    started: number;
    completed: number;
    abandoned: number;
    conversion_rate: number;
    completion_rate: number;
  };
  drop_off_by_step: Array<{
    completion_percent: number;
    count: number;
  }>;
}

export interface PaymentForecast {
  historical: any[];
  projections: Array<{
    month: Date;
    estimated_amount: number;
    confidence: number;
  }>;
  trend: {
    direction: string;
    monthly_change: number;
  };
  conversion_rate: number;
}

export interface BudgetSimulation {
  additional_users: number;
  estimated_active_users: number;
  estimated_points_cost: number;
  estimated_payout_cost: number;
  monthly_impact: number;
  assumptions: {
    avg_points_per_user: number;
    participation_rate: number;
    payout_conversion_rate: number;
  };
}

export interface AnomaliesReport {
  timestamp: Date;
  anomalies: {
    surveys: any[];
    payments: any[];
    fraud: any[];
  };
  total_anomalies: number;
}

export interface RealtimeMetrics {
  timestamp: Date;
  metrics: {
    online_users: number;
    active_responses: number;
    responses_per_minute: number;
    new_registrations: number;
  };
  alerts: Alert[];
}

// ================================================================
// SERVICE PRINCIPAL
// ================================================================

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/dashboard`;

  // Cache des données
  private overviewCache$ = new BehaviorSubject<OverviewMetrics | null>(null);
  private realtimeCache$ = new BehaviorSubject<RealtimeMetrics | null>(null);
  private alertsCache$ = new BehaviorSubject<Alert[]>([]);

  // Observables publics
  overview$ = this.overviewCache$.asObservable();
  realtime$ = this.realtimeCache$.asObservable();
  alerts$ = this.alertsCache$.asObservable();

  // ================================================================
  // 1. OVERVIEW
  // ================================================================

  getOverview(period: 'today' | 'week' | 'month' | 'quarter' | 'year' = 'today'): Observable<OverviewMetrics> {
    return this.http.get<OverviewMetrics>(`${this.apiUrl}/overview`, {
      params: { period }
    }).pipe(
      tap(data => this.overviewCache$.next(data))
    );
  }

  getTrafficUsage(period: string = 'today'): Observable<TrafficUsage> {
    return this.http.get<TrafficUsage>(`${this.apiUrl}/overview/traffic`, {
      params: { period }
    });
  }

  getProductionQuality(period: string = 'today'): Observable<ProductionQuality> {
    return this.http.get<ProductionQuality>(`${this.apiUrl}/overview/production`, {
      params: { period }
    });
  }

  getEconomyPayments(period: string = 'today'): Observable<EconomyPayments> {
    return this.http.get<EconomyPayments>(`${this.apiUrl}/overview/economy`, {
      params: { period }
    });
  }

  getSecurityFraud(period: string = 'today'): Observable<SecurityFraud> {
    return this.http.get<SecurityFraud>(`${this.apiUrl}/overview/security`, {
      params: { period }
    });
  }

  getSystemHealth(): Observable<SystemHealth> {
    return this.http.get<SystemHealth>(`${this.apiUrl}/overview/health`);
  }

  // ================================================================
  // 2. SURVEYS ANALYTICS
  // ================================================================

  getSurveyFunnel(surveyId: number): Observable<SurveyFunnel> {
    return this.http.get<SurveyFunnel>(`${this.apiUrl}/surveys/funnel/${surveyId}`);
  }

  getSurveyCompletionHeatmap(surveyId?: number): Observable<any> {
    let params = new HttpParams();
    if (surveyId) params = params.set('surveyId', surveyId.toString());

    return this.http.get<any>(`${this.apiUrl}/surveys/completion-heatmap`, { params });
  }

  getSurveyAudience(surveyId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/surveys/${surveyId}/audience`);
  }

  getSurveyQuality(surveyId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/surveys/${surveyId}/quality`);
  }

  // ================================================================
  // 3. PANÉLISTES (UTILISATEURS)
  // ================================================================

  getUserOnboardingFunnel(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/users/onboarding-funnel`);
  }

  getUserSegmentation(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/users/segmentation`);
  }

  getUserRetentionCohorts(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/users/retention-cohorts`);
  }

  getUserValue(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/users/value`);
  }

  // ================================================================
  // 4. PAIEMENTS
  // ================================================================

  getPaymentBacklog(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/payments/backlog`);
  }

  getPaymentSLA(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/payments/sla`);
  }

  getPaymentRisk(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/payments/risk`);
  }

  getPaymentCosts(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/payments/costs`);
  }

  // ================================================================
  // 5. FRAUDE & SÉCURITÉ
  // ================================================================

  getFraudAnomalies(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/fraud/anomalies`);
  }

  getFraudHeatmap(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/fraud/heatmap`);
  }

  getUserFraudScores(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/fraud/user-scores`);
  }

  // ================================================================
  // 6. TEMPS RÉEL
  // ================================================================

  getRealtimeMetrics(): Observable<RealtimeMetrics> {
    return this.http.get<RealtimeMetrics>(`${this.apiUrl}/realtime`).pipe(
      tap(data => {
        this.realtimeCache$.next(data);
        if (data.alerts && data.alerts.length > 0) {
          this.alertsCache$.next(data.alerts);
        }
      })
    );
  }

  getRealtimeAlerts(): Observable<Alert[]> {
    return this.http.get<Alert[]>(`${this.apiUrl}/realtime/alerts`).pipe(
      tap(alerts => this.alertsCache$.next(alerts))
    );
  }

  // Auto-refresh avec intervalle
  startAutoRefresh(intervalMs: number = 30000): Observable<RealtimeMetrics> {
    return interval(intervalMs).pipe(
      switchMap(() => this.getRealtimeMetrics())
    );
  }

  // ================================================================
  // 7. PRÉDICTIONS & PROJECTIONS
  // ================================================================

  getPaymentForecast(months: number = 6): Observable<PaymentForecast> {
    return this.http.get<PaymentForecast>(`${this.apiUrl}/predictions/payment-forecast`, {
      params: { months: months.toString() }
    });
  }

  getPointsProjection(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/predictions/points-projection`);
  }

  simulateBudgetImpact(additionalUsers: number): Observable<BudgetSimulation> {
    return this.http.get<BudgetSimulation>(`${this.apiUrl}/predictions/budget-simulation`, {
      params: { users: additionalUsers.toString() }
    });
  }

  // ================================================================
  // 8. DÉTECTION D'ANOMALIES
  // ================================================================

  detectAnomalies(): Observable<AnomaliesReport> {
    return this.http.get<AnomaliesReport>(`${this.apiUrl}/anomalies/detect`);
  }

  detectSurveyAnomalies(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/anomalies/surveys`);
  }

  detectPaymentAnomalies(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/anomalies/payments`);
  }

  detectFraudPatterns(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/anomalies/fraud`);
  }

  // ================================================================
  // DASHBOARDS SPÉCIALISÉS PAR RÔLE
  // ================================================================

  getAdminDashboard(period: string = 'today'): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/admin/summary`, {
      params: { period }
    });
  }

  getOpsDashboard(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/ops/payment-dashboard`);
  }

  getGrowthDashboard(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/growth/acquisition-dashboard`);
  }

  getSecurityDashboard(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/security/threat-dashboard`);
  }

  // ================================================================
  // MÉTHODES UTILITAIRES
  // ================================================================

  // Formater en FCFA (tolère null/undefined/NaN)
  formatCurrency(amount: number | null | undefined): string {
    const n = Number(amount);
    if (!isFinite(n)) return '0 XOF';
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XOF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(n);
  }

  // Formater en pourcentage (tolère null/undefined/NaN, clamp 0–100)
  formatPercentage(value: number | null | undefined): string {
    let n = Number(value);
    if (!isFinite(n)) n = 0;
    if (n > 100) n = 100;
    if (n < 0) n = 0;
    return `${n.toFixed(1)}%`;
  }

  // Formater les nombres (tolère null/undefined/NaN et les négatifs)
  formatNumber(value: number | null | undefined): string {
    const n = Number(value);
    if (!isFinite(n)) return '0';
    const abs = Math.abs(n);
    const sign = n < 0 ? '- ' : '';

    if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1)}B`;
    if (abs >= 1_000_000)     return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000)         return `${sign}${(abs / 1_000).toFixed(1)}K`;

    // Pour les “petits” nombres, garde le séparateur français
    return `${sign}${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(abs)}`;
  }

  // Obtenir la couleur selon le statut
  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      excellent: '#4CAF50',
      good: '#8BC34A',
      warning: '#FF9800',
      critical: '#F44336',
      up: '#4CAF50',
      down: '#F44336',
      stable: '#2196F3'
    };
    return colors[status] || '#9E9E9E';
  }

  // Obtenir l'icône selon le statut
  getStatusIcon(status: string): string {
    const icons: Record<string, string> = {
      excellent: 'check_circle',
      good: 'thumb_up',
      warning: 'warning',
      critical: 'error',
      up: 'trending_up',
      down: 'trending_down',
      stable: 'trending_flat'
    };
    return icons[status] || 'help';
  }

  // Calculer le score de santé système
  calculateSystemHealth(health: SystemHealth): 'excellent' | 'good' | 'warning' | 'critical' {
    if (health.uptime_percentage >= 99.9 && health.error_rate < 0.1) {
      return 'excellent';
    } else if (health.uptime_percentage >= 99 && health.error_rate < 1) {
      return 'good';
    } else if (health.uptime_percentage >= 95 && health.error_rate < 5) {
      return 'warning';
    }
    return 'critical';
  }

  // Obtenir la couleur de sévérité
  getSeverityColor(severity: string): string {
    const colors: Record<string, string> = {
      low: '#4CAF50',
      medium: '#FF9800',
      high: '#FF5722',
      critical: '#F44336'
    };
    return colors[severity] || '#9E9E9E';
  }

  // Export du dashboard
  exportDashboard(format: 'pdf' | 'csv' | 'excel' = 'pdf', data: any): void {
    // Implémentation de l'export côté client
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dashboard_${new Date().toISOString()}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  }



}
