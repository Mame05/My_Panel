// projects/shared-services/src/lib/dashboard/dashboard.service.ts

import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import {environment} from '@env/admin';

export interface DashboardStats {
  profile: {
    completionRate: number;
    daysSinceLastLogin: number;
  };
  surveys: {
    available: number;
    accepted: number;
    completed: number;
    pending: number;
    completionPercentage: number;
    averageTimeMinutes: number;
  };
  earnings: {
    availablePoints: number;
    totalEarned: number;
    totalWithdrawn: number;
    pendingPayment: number;
  };
  gamification: {
    level: number;
    xp: number;
    nextLevelXp: number;
    badges: number;
    rank: number;
  };
  referral: {
    code: string;
    affiliatesCount: number;
    bonusEarned: number;
  };
  chartData: {
    lastThreeMonths: Array<{
      month: string;
      points: number;
    }>;
  };
  eligibleSurveys: Array<{
    id: number;
    title: string;
    description: string;
    points_reward: number;
    xp_reward: number;
    estimated_duration: number;
  }>;
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/panelist/dashboard`;

  // Cache des stats
  private dashboardCache = new BehaviorSubject<DashboardStats | null>(null);
  public dashboard$ = this.dashboardCache.asObservable();

  // FIX: Retourner Observable<DashboardStats | null> ou filtrer les valeurs null
  getDashboardStats(refresh = false): Observable<DashboardStats | null> {
    if (!refresh && this.dashboardCache.value) {
      return of(this.dashboardCache.value);  // Utiliser 'of' pour créer un Observable
    }

    return this.http.get<DashboardStats>(`${this.apiUrl}/stats`).pipe(
      tap(stats => this.dashboardCache.next(stats))
    );
  }

  getRecentActivity(): Observable<any> {
    return this.http.get(`${this.apiUrl}/recent-activity`);
  }

  getPointsHistory(): Observable<any> {
    return this.http.get(`${this.apiUrl}/points-history`);
  }

  refreshDashboard(): void {
    this.getDashboardStats(true).subscribe();
  }
}
