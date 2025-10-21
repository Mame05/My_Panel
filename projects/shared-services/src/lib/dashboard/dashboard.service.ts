// projects/shared-services/src/lib/dashboard/dashboard.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import {catchError, map, tap} from 'rxjs/operators';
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


export interface UserBadgeProgress {
  unlockedCount: number;
  totalBadges: number;
  recentBadges: Array<{
    id: number;
    badge: {
      id: number;
      name: string;
      description: string | null;
      icon: string | null;
      rarity: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
    };
    unlockedAt: Date;
  }>;
}

export interface LatestSurvey {
  id: number;
  title: string;
  description: string | null;
  category: string;
  estimatedDuration: number;
  rewardPoints: number;
  rewardXp: number;
  views: number;
  completionRate: number;
  publishedAt: Date;
  isNew: boolean;
}

export interface LatestAnalysis {
  id: number;
  title: string;
  excerpt: string;
  surveyTitle: string;
  isAiGenerated: boolean;
  views: number;
  likes: number;
  comments: number;
  publishedAt: Date;
  isNew: boolean;
}

export interface LatestUpdates {
  latestSurvey: LatestSurvey | null;
  latestAnalysis: LatestAnalysis | null;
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



  /**
   * 🏆 Récupérer le progress des badges (version dashboard simplifiée)
   */
  getUserBadgeProgress(): Observable<UserBadgeProgress> {
    return this.http.get<any>(`${this.apiUrl}/badges/progress`).pipe(
      //                                       ✅ CHANGER EN /badges/progress
      map((response) => ({
        unlockedCount: response.unlockedCount || 0,
        totalBadges: response.totalBadges || 0,
        recentBadges: (response.recentBadges || []).map((item: any) => ({
          id: item.id,
          badge: {
            id: item.badge.id,
            name: item.badge.name,
            description: item.badge.description,
            icon: item.badge.icon,
            rarity: item.badge.rarity,
          },
          unlockedAt: new Date(item.unlockedAt),
        })),
      })),
      catchError((error) => {
        console.error('Error fetching user badge progress:', error);
        return of({
          unlockedCount: 0,
          totalBadges: 0,
          recentBadges: [],
        });
      })
    );
  }

  /**
   * 📰 Récupérer les dernières nouveautés (sondage + analyse)
   */
  getLatestUpdates(): Observable<LatestUpdates> {
    return this.http.get<any>(`${this.apiUrl}/latest-updates`).pipe(
      map((response) => ({
        latestSurvey: response.latestSurvey
          ? {
            id: response.latestSurvey.id,
            title: response.latestSurvey.title,
            description: response.latestSurvey.description,
            category: response.latestSurvey.category?.name || 'Général',
            estimatedDuration: response.latestSurvey.estimatedDuration,
            rewardPoints: response.latestSurvey.pointsReward,
            rewardXp: response.latestSurvey.xpReward,
            views: response.latestSurvey.viewCount || 0,
            completionRate: response.latestSurvey.completionRate || 0,
            publishedAt: new Date(response.latestSurvey.publishedAt),
            isNew: response.latestSurvey.isNew || false,
          }
          : null,
        latestAnalysis: response.latestAnalysis
          ? {
            id: response.latestAnalysis.id,
            title: response.latestAnalysis.title,
            excerpt: response.latestAnalysis.excerpt,
            surveyTitle: response.latestAnalysis.survey?.title || '',
            isAiGenerated: response.latestAnalysis.aiGenerated || false,
            views: response.latestAnalysis.viewCount || 0,
            likes: response.latestAnalysis.likeCount || 0,
            comments: response.latestAnalysis.commentCount || 0,
            publishedAt: new Date(response.latestAnalysis.publishedAt),
            isNew: response.latestAnalysis.isNew || false,
          }
          : null,
      })),
      catchError((error) => {
        console.error('Error fetching latest updates:', error);
        return of({
          latestSurvey: null,
          latestAnalysis: null,
        });
      })
    );
  }



}
