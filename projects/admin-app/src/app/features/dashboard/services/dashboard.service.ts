// ================================================================
// DASHBOARD SERVICE - FRONTEND
// ================================================================
// Fichier: projects/admin-app/src/app/features/dashboard/services/dashboard.service.ts

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, interval, switchMap } from 'rxjs';
import {environment} from '@env/admin';

export interface DashboardStats {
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

export interface RealtimeData {
  online_users: any[];
  recent_activities: any[];
  active_surveys: any[];
  system_alerts: any[];
}

export interface ChartData {
  userGrowth: any;
  surveyCompletion: any;
  revenue: any;
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/dashboard`;

  // Cache des données
  private statsCache$ = new BehaviorSubject<DashboardStats | null>(null);
  private realtimeCache$ = new BehaviorSubject<RealtimeData | null>(null);

  // Observable publics
  stats$ = this.statsCache$.asObservable();
  realtime$ = this.realtimeCache$.asObservable();

  // Méthode principale pour récupérer les stats
  getStats(filters?: any): Observable<any> {
    let params = new HttpParams();

    if (filters?.period) params = params.set('period', filters.period);
    if (filters?.dateFrom) params = params.set('dateFrom', filters.dateFrom.toISOString());
    if (filters?.dateTo) params = params.set('dateTo', filters.dateTo.toISOString());

    return this.http.get<any>(`${this.apiUrl}/main`, { params })
      .pipe(
        switchMap(response => {
          // Mettre à jour le cache
          if (response.stats) {
            this.statsCache$.next(response.stats);
          }
          if (response.realtime) {
            this.realtimeCache$.next(response.realtime);
          }
          return [response];
        })
      );
  }

  // Récupérer les données pour les graphiques
  getChartData(filters?: any): Observable<ChartData> {
    let params = new HttpParams();

    if (filters?.period) params = params.set('period', filters.period);
    if (filters?.chartType) params = params.set('chartType', filters.chartType);

    return this.http.get<ChartData>(`${this.apiUrl}/charts`, { params });
  }

  // Récupérer les données temps réel
  getRealtimeData(): Observable<RealtimeData> {
    return this.http.get<RealtimeData>(`${this.apiUrl}/realtime`)
      .pipe(
        switchMap(data => {
          this.realtimeCache$.next(data);
          return [data];
        })
      );
  }

  // Récupérer les activités récentes
  getRecentActivities(limit: number = 20, resource?: string): Observable<any[]> {
    let params = new HttpParams().set('limit', limit.toString());
    if (resource) params = params.set('resource', resource);

    return this.http.get<any[]>(`${this.apiUrl}/activities`, { params });
  }

  // Stats détaillées des utilisateurs
  getUserDetailedStats(groupBy?: string): Observable<any> {
    let params = new HttpParams();
    if (groupBy) params = params.set('groupBy', groupBy);

    return this.http.get<any>(`${this.apiUrl}/user-stats`, { params });
  }

  // Stats détaillées des sondages
  getSurveyDetailedStats(period: string = 'month'): Observable<any> {
    const params = new HttpParams().set('period', period);
    return this.http.get<any>(`${this.apiUrl}/survey-stats`, { params });
  }

  // Stats financières détaillées
  getFinancialDetailedStats(period: string = 'month', groupBy: string = 'day'): Observable<any> {
    const params = new HttpParams()
      .set('period', period)
      .set('groupBy', groupBy);

    return this.http.get<any>(`${this.apiUrl}/financial-stats`, { params });
  }

  // Métriques de performance
  getPerformanceMetrics(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/performance`);
  }

  // Auto-refresh - à appeler depuis le composant
  startAutoRefresh(intervalMs: number = 30000): Observable<any> {
    return interval(intervalMs).pipe(
      switchMap(() => this.getStats())
    );
  }

  // Export dashboard
  exportDashboard(format: 'pdf' | 'excel' = 'pdf', filters?: any): Observable<Blob> {
    let params = new HttpParams().set('format', format);

    if (filters?.period) params = params.set('period', filters.period);
    if (filters?.dateFrom) params = params.set('dateFrom', filters.dateFrom.toISOString());
    if (filters?.dateTo) params = params.set('dateTo', filters.dateTo.toISOString());

    return this.http.get(`${this.apiUrl}/export`, {
      params,
      responseType: 'blob'
    });
  }

  // Méthodes utilitaires pour formater les données
  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XOF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  }

  formatPercentage(value: number): string {
    return `${value.toFixed(1)}%`;
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat('fr-FR').format(value);
  }

  // Calcul du statut système basé sur les métriques
  calculateSystemHealth(performance: any): 'excellent' | 'good' | 'warning' | 'critical' {
    if (performance.uptime_percentage >= 99.9 && performance.error_rate < 0.1) {
      return 'excellent';
    } else if (performance.uptime_percentage >= 99 && performance.error_rate < 1) {
      return 'good';
    } else if (performance.uptime_percentage >= 95 && performance.error_rate < 5) {
      return 'warning';
    }
    return 'critical';
  }

  // Générer des données mock pour les tests (à supprimer en production)
  generateMockData(): DashboardStats {
    return {
      users: {
        total: 6102,
        active: 4851,
        new_today: 127,
        new_week: 892,
        online_now: 342,
        by_role: [
          { role: 'Panéliste', count: 5800 },
          { role: 'Modérateur', count: 250 },
          { role: 'Admin', count: 50 },
          { role: 'Super Admin', count: 2 }
        ],
        growth_percentage: 12.5
      },
      surveys: {
        total: 142,
        active: 28,
        completed_today: 456,
        response_rate: 68.5,
        avg_completion_time: 12,
        total_responses: 28450,
        pending_validation: 234
      },
      financial: {
        total_revenue: 45600000,
        revenue_today: 1250000,
        revenue_month: 8900000,
        pending_payments: 2340000,
        avg_payment: 5000,
        total_paid: 4521
      },
      security: {
        active_sessions: 342,
        failed_attempts: 23,
        blocked_ips: 5,
        fraud_alerts: 2,
        critical_events: 0
      },
      performance: {
        avg_response_time: 250,
        uptime_percentage: 99.95,
        error_rate: 0.05,
        api_calls_today: 125430
      }
    };
  }
}
