// ================================================================
// REWARDS ADMIN SERVICE
// projects/admin-app/src/app/features/rewards/services/rewards-admin.service.ts
// ================================================================

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

// ===== INTERFACES =====

export interface Badge {
  id: number;
  name: string;
  description: string;
  icon: string;
  image_url?: string;
  color: string;
  xp_required: number;
  criteria: any; // JSON
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  is_active: boolean;
  sort_order: number;
  earnedCount?: number;
  created_at: Date;
  updated_at: Date;
}

export interface UserBadge {
  id: number;
  user_id: number;
  badge_id: number;
  earned_at: Date;
  progress_data: any;
  is_visible: boolean;
  badge?: Badge;
  user?: {
    id: number;
    firstname: string;
    lastname: string;
    level: number;
  };
}

export interface XpTransaction {
  id: number;
  user_id: number;
  amount: number;
  action_type: string;
  source_type: string;
  source_id?: number;
  description: string;
  metadata: any;
  created_at: Date;
}

export interface SystemStats {
  users: {
    total: number;
    avgLevel: number;
    avgXp: number;
  };
  xp: {
    totalAwarded: number;
    avgPerUser: number;
    dailyAverage: number;
  };
  badges: {
    available: number;
    totalEarned: number;
    avgPerUser: number;
  };
  activity: {
    today: number;
    week: number;
    month: number;
  };
}

export interface BadgeSystemStats {
  totalBadges: number;
  activeBadges: number;
  totalEarned: number;
  mostPopular: Array<{ name: string; earnedCount: number }>;
  rareityDistribution: Record<string, number>;
  recentUnlocks: Array<{
    badgeName: string;
    badgeRarity: string;
    userName: string;
    earnedAt: Date;
  }>;
}

export interface LeaderboardEntry {
  rank: number;
  user: {
    id: number;
    name: string;
    level: number;
  };
  xp: number;
  badgeCount?: number;
}

export interface CreateBadgeDto {
  name: string;
  description: string;
  icon: string;
  image_url?: string;
  color: string;
  xp_required: number;
  criteria?: any;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  is_active: boolean;
  sort_order?: number;
}

export interface User {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  level: number;
  xp: number;
  total_points: number;
}

export interface UserBadgeInfo {
  userId: number;
  userName: string;
  userEmail: string;
  userLevel: number;
  totalXp: number;
  badgesCount: number;
  badges: Array<{
    id: number;
    name: string;
    icon: string;
    color: string;
    rarity: string;
    imageUrl?: string;
    earnedAt: Date;
  }>;
}

export interface UpdateBadgeDto extends Partial<CreateBadgeDto> {}

@Injectable({
  providedIn: 'root'
})
export class RewardsAdminService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/rewards`;
  private badgesUrl = `${environment.apiUrl}/rewards/badges`;

  // ===== SYSTEM STATS =====

  getSystemStats(): Observable<SystemStats> {
    return this.http.get<SystemStats>(`${this.apiUrl}/admin/stats`);
  }

  getBadgeSystemStats(): Observable<BadgeSystemStats> {
    return this.http.get<BadgeSystemStats>(`${this.badgesUrl}/admin/stats`);
  }

  // ===== BADGES MANAGEMENT =====

  getAllBadges(includeInactive = false): Observable<Badge[]> {
    const params = new HttpParams().set('includeInactive', includeInactive.toString());
    return this.http.get<Badge[]>(`${this.badgesUrl}/admin/all`, { params });
  }

  getAvailableBadges(): Observable<Badge[]> {
    return this.http.get<Badge[]>(`${this.badgesUrl}/available`);
  }

  getBadgeById(badgeId: number): Observable<Badge> {
    return this.http.get<Badge>(`${this.badgesUrl}/${badgeId}`);
  }

  createBadge(badge: CreateBadgeDto): Observable<Badge> {
    return this.http.post<Badge>(`${this.badgesUrl}/admin/create`, badge);
  }

  updateBadge(badgeId: number, badge: UpdateBadgeDto): Observable<Badge> {
    return this.http.patch<Badge>(`${this.badgesUrl}/admin/${badgeId}`, badge);
  }

  deleteBadge(badgeId: number): Observable<void> {
    return this.http.delete<void>(`${this.badgesUrl}/admin/${badgeId}`);
  }

  toggleBadgeActive(badgeId: number, isActive: boolean): Observable<Badge> {
    return this.http.patch<Badge>(`${this.badgesUrl}/admin/${badgeId}/toggle`, { is_active: isActive });
  }

  // ===== MANUAL BADGE UNLOCK =====

  unlockBadgeForUser(badgeId: number, userId: number): Observable<UserBadge> {
    return this.http.post<UserBadge>(`${this.badgesUrl}/admin/unlock/${badgeId}/user/${userId}`, {});
  }

  // ===== USER BADGES =====

  getUserBadges(userId: number): Observable<{
    earned: UserBadge[];
    available: Badge[];
    stats: {
      totalEarned: number;
      totalAvailable: number;
      completionRate: number;
      rareityBreakdown: Record<string, number>;
    };
  }> {
    return this.http.get<any>(`${this.badgesUrl}/user/${userId}`);
  }


  // ===== XP CONFIGURATION =====

  /**
   * ⚙️ Récupérer la configuration XP
   */
  getXpConfig(): Observable<Record<string, number>> {
    return this.http.get<Record<string, number>>(`${this.apiUrl}/xp/admin/config`);
  }

  /**
   * 💾 Mettre à jour la configuration XP
   */
  updateXpConfig(config: Record<string, number>): Observable<{
    message: string;
    updated: number;
    errors: string[];
    timestamp: string;
  }> {
    return this.http.put<{
      message: string;
      updated: number;
      errors: string[];
      timestamp: string;
    }>(`${this.apiUrl}/xp/admin/config`, config);
  }

  /**
   * 🔄 Réinitialiser la configuration XP
   */
  resetXpConfig(): Observable<{
    message: string;
    reset: number;
    errors: string[];
    timestamp: string;
  }> {
    return this.http.post<{
      message: string;
      reset: number;
      errors: string[];
      timestamp: string;
    }>(`${this.apiUrl}/xp/admin/config/reset`, {});
  }

  /**
   * 🔄 Rafraîchir le cache de configuration
   */
  refreshXpConfigCache(): Observable<any> {
    return this.http.post(`${this.apiUrl}/xp/admin/config/refresh`, {});
  }


  // ===== LEADERBOARD =====

  getLeaderboard(
    type: 'xp' | 'level' | 'badges' = 'xp',
    limit = 50
  ): Observable<LeaderboardEntry[]> {
    const params = new HttpParams()
      .set('type', type)
      .set('limit', limit.toString());
    return this.http.get<LeaderboardEntry[]>(`${this.apiUrl}/leaderboard`, { params });
  }

  // ===== XP TRANSACTIONS =====

  getXpTransactions(
    page = 1,
    limit = 50,
    userId?: number,
    actionType?: string
  ): Observable<{
    data: XpTransaction[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    if (userId) params = params.set('userId', userId.toString());
    if (actionType) params = params.set('actionType', actionType);

    return this.http.get<any>(`${this.apiUrl}/admin/xp-transactions`, { params });
  }

  // ===== SEARCH & FILTERS =====

  searchBadges(query?: string, rarity?: string): Observable<{
    total: number;
    badges: Badge[];
    filters: {
      searchTerm: string | null;
      rarity: string | null;
    };
  }> {
    let params = new HttpParams();
    if (query) params = params.set('q', query);
    if (rarity) params = params.set('rarity', rarity);

    return this.http.get<any>(`${this.badgesUrl}/search`, { params });
  }

  // ===== BULK OPERATIONS =====

  bulkToggleBadges(badgeIds: number[], isActive: boolean): Observable<void> {
    return this.http.post<void>(`${this.badgesUrl}/admin/bulk-toggle`, {
      badge_ids: badgeIds,
      is_active: isActive
    });
  }

  bulkDeleteBadges(badgeIds: number[]): Observable<void> {
    return this.http.post<void>(`${this.badgesUrl}/admin/bulk-delete`, {
      badge_ids: badgeIds
    });
  }

  // ===== UTILITIES =====

  getRarityColor(rarity: string): string {
    const colors: Record<string, string> = {
      common: '#9ca3af',
      rare: '#3b82f6',
      epic: '#8b5cf6',
      legendary: '#f59e0b'
    };
    return colors[rarity] || colors['common'];
  }

  getRarityLabel(rarity: string): string {
    const labels: Record<string, string> = {
      common: 'Commun',
      rare: 'Rare',
      epic: 'Épique',
      legendary: 'Légendaire'
    };
    return labels[rarity] || labels['common'];
  }

  formatXpAmount(xp: number): string {
    if (xp >= 1000000) return `${(xp / 1000000).toFixed(1)}M`;
    if (xp >= 1000) return `${(xp / 1000).toFixed(1)}k`;
    return xp.toString();
  }


  /**
   * 🔍 Rechercher des utilisateurs
   */
  searchUsers(query: string, limit = 20): Observable<User[]> {
    const params = new HttpParams()
      .set('q', query)
      .set('limit', limit.toString());

    return this.http.get<User[]>(`${this.apiUrl}/users/search`, { params });
  }

// ===== USERS WITH BADGES =====

  /**
   * 👥 Récupérer les utilisateurs avec leurs badges
   */
  getUsersWithBadges(
    page = 1,
    limit = 20,
    search?: string,
    minBadges?: number,
    rarity?: string
  ): Observable<{
    data: UserBadgeInfo[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    if (search) params = params.set('search', search);
    if (minBadges !== null && minBadges !== undefined) {
      params = params.set('minBadges', minBadges.toString());
    }
    if (rarity) params = params.set('rarity', rarity);

    return this.http.get<{
      data: UserBadgeInfo[];
      meta: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
    }>(`${this.badgesUrl}/admin/users-badges`, { params });
  }


  /**
   * 📸 Upload image de badge
   */
  uploadBadgeImage(badgeId: number, file: File): Observable<{
    message: string;
    badge: { id: number; name: string; image_url: string };
    imageUrls: { thumbnail: string; small: string; medium: string };
  }> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<any>(`${this.badgesUrl}/admin/${badgeId}/image`, formData);
  }

  /**
   * 🗑️ Supprimer image de badge
   */
  deleteBadgeImage(badgeId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.badgesUrl}/admin/${badgeId}/image`);
  }




}
