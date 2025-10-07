// projects/shared-services/src/lib/dashboard/dashboard.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from '@env/admin';

/** ==== DTOs principaux ==== */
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
    lastThreeMonths: Array<{ month: string; points: number }>;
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

/** ==== DTOs additionnels (nouveaux endpoints) ==== */
export interface OverviewDto {
  surveys: {
    accepted: number;
    completed: number;
    total: number;
    pending: number;
    completionPercentage: number;
    averageTimeMinutes: number;
  };
  payments: {
    totalWithdrawn: number;
    pendingAmount: number;
  };
  profile: {
    daysSinceLastLogin: number;
  };
}

export interface SurveyListsDto {
  waiting: any[];
  accepted: any[];
  declined: any[];
  finished: any[];
  all: any[];
}

export interface BannerProfileDto {
  user: { id: number; firstname: string; lastname: string; available_points: number };
  active_surveys: number;
  point_value_cfa: number;
  total_withdrawn_cfa: number;
}

export interface BannerInfoDto {
  user: { id: number; firstname: string; lastname: string };
  active_surveys: number;
  point_value_cfa: number;
  withdrawn_cfa: number;
  pending_cfa: number;
}

export interface ProfilingCheckDto {
  completionRate: number;
  phoneVerified: boolean;
  emailVerified: boolean;
}

export interface PublicInformationDto {
  popular_surveys: Array<{
    id: number;
    title: string;
    description?: string;
    points_reward: number;
    xp_reward: number;
    estimated_duration?: number;
  }>;
  public_results: Array<{
    id: number;
    survey_id: number;
    title: string;
    content: string;
    like_count: number;
    view_count: number;
  }>;
}

/** ==== Service ==== */
@Injectable({ providedIn: 'root' })
export class DashboardService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/panelist/dashboard`;

  // Cache des stats (optionnel)
  private dashboardCache = new BehaviorSubject<DashboardStats | null>(null);
  public dashboard$ = this.dashboardCache.asObservable();

  /** KPIs principaux (avec cache) */
  getDashboardStats(refresh = false): Observable<DashboardStats | null> {
    if (!refresh && this.dashboardCache.value) {
      return of(this.dashboardCache.value);
    }
    return this.http.get<DashboardStats>(`${this.apiUrl}/stats`).pipe(
      tap((stats) => this.dashboardCache.next(stats))
    );
  }

  refreshDashboard(): void {
    this.getDashboardStats(true).subscribe();
  }

  /** Activité récente & historique des points (déjà présents) */
  getRecentActivity(): Observable<any> {
    return this.http.get(`${this.apiUrl}/recent-activity`);
  }

  getPointsHistory(): Observable<Array<{ month: string; points: number }>> {
    return this.http.get<Array<{ month: string; points: number }>>(`${this.apiUrl}/points-history`);
  }

  /** ==== Nouveaux endpoints alignés sur le controller ==== */

  // Vue d’ensemble (surveys, paiements, profil)
  getOverview(): Observable<OverviewDto> {
    return this.http.get<OverviewDto>(`${this.apiUrl}/overview`);
  }

  // Listes par statut
  getSurveyLists(): Observable<SurveyListsDto> {
    return this.http.get<SurveyListsDto>(`${this.apiUrl}/surveys/lists`);
  }

  // Actions accepter / décliner
  acceptSurvey(userSurveyId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/surveys/${userSurveyId}/accept`, {});
  }

  declineSurvey(userSurveyId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/surveys/${userSurveyId}/decline`, {});
  }

  // Bannières
  getBannerProfile(): Observable<BannerProfileDto> {
    return this.http.get<BannerProfileDto>(`${this.apiUrl}/banner/profile`);
  }

  getBannerInfo(): Observable<BannerInfoDto> {
    return this.http.get<BannerInfoDto>(`${this.apiUrl}/banner/info`);
  }

  // Profiling check
  getProfilingCheck(): Observable<ProfilingCheckDto> {
    return this.http.get<ProfilingCheckDto>(`${this.apiUrl}/profiling/check`);
  }

  // Mise à jour pays / genre
  setCountryAndGender(payload: { country_id?: number; gender?: string }): Observable<any> {
    // Le backend utilise le userId issu du JWT, donc pas besoin d’envoyer userId
    return this.http.patch(`${this.apiUrl}/profile/country`, payload);
  }

  // Filleuls
  getReferred(): Observable<{ total: number; referred: Array<{ id: number; firstname: string; lastname: string; created_at: string }> }> {
    return this.http.get<{ total: number; referred: Array<{ id: number; firstname: string; lastname: string; created_at: string }> }>(
      `${this.apiUrl}/referred`
    );
  }

  // Infos publiques (surveys populaires + analyses)
  getPublicInformation(): Observable<PublicInformationDto> {
    return this.http.get<PublicInformationDto>(`${this.apiUrl}/public-information`);
  }
}
