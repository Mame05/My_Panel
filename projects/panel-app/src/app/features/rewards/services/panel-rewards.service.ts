// projects/panel-app/src/app/features/rewards/services/panel-rewards.service.ts

import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '@env/admin';

export type BadgeRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface Badge {
  id: number;
  name: string;
  description: string | null;
  icon: string | null;
  image_url: string | null;
  color: string | null;
  xp_required: number;
  criteria: any;
  rarity: BadgeRarity;
  is_active: boolean;
  sort_order: number;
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
}

export interface UserBadgesResponse {
  earned: UserBadge[];
  available: Badge[];
  stats: {
    totalEarned: number;
    totalAvailable: number;
    completionRate: number;
    rareityBreakdown: Record<BadgeRarity, number>;
  };
}

@Injectable({
  providedIn: 'root'
})
export class PanelRewardsService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/rewards`;

  /**
   * 🎖️ Récupérer mes badges
   */
  getMyBadges(): Observable<UserBadgesResponse> {
    return this.http.get<any>(`${this.apiUrl}/badges/my-badges`).pipe(
      map(response => this.mapBadgesResponse(response))
    );
  }

  /**
   * 🎖️ Récupérer un badge par ID
   */
  getBadgeById(badgeId: number): Observable<Badge> {
    return this.http.get<any>(`${this.apiUrl}/badges/${badgeId}`).pipe(
      map(badge => this.mapBadge(badge))
    );
  }

  /**
   * 🔍 Vérifier les badges débloquables
   */
  checkUnlockableBadges(): Observable<UserBadge[]> {
    return this.http.post<any>(`${this.apiUrl}/badges/check-unlock`, {}).pipe(
      map(response => {
        if (response.newBadges && Array.isArray(response.newBadges)) {
          return response.newBadges.map((ub: any) => this.mapUserBadge(ub));
        }
        return [];
      })
    );
  }

  /**
   * 👤 Mon profil complet (XP, niveau, badges)
   */
  getMyProfile(): Observable<{
    user: {
      id: number;
      firstname: string;
      lastname: string;
      level: number;
      xp: number;
      next_level_xp: number;
    };
    badges: {
      total: number;
      earned: number;
      recent: UserBadge[];
    };
    leaderboard: {
      rank: number;
      percentile: number;
    };
  }> {
    return this.http.get<any>(`${this.apiUrl}/profile`);
  }

  // ===== MAPPING UTILITIES =====

  /**
   * Mapper la réponse badges du backend
   * Backend utilise camelCase, frontend utilise snake_case
   */
  private mapBadgesResponse(response: any): UserBadgesResponse {
    return {
      earned: response.earned?.map((item: any) => this.mapEarnedBadge(item)) || [],
      available: response.available?.map((item: any) => this.mapBadge(item)) || [],
      stats: {
        totalEarned: response.stats?.totalEarned || 0,
        totalAvailable: response.stats?.totalAvailable || 0,
        completionRate: response.stats?.completionRate || 0,
        rareityBreakdown: response.stats?.rareityBreakdown || {}
      }
    };
  }

  /**
   * Mapper un badge débloqué (earned)
   */
  private mapEarnedBadge(item: any): UserBadge {
    return {
      id: item.id,
      user_id: item.user_id || item.userId,
      badge_id: item.badge_id || item.badgeId,
      earned_at: new Date(item.earned_at || item.earnedAt),
      progress_data: item.progress_data || item.progressData,
      is_visible: item.is_visible ?? item.isVisible ?? true,
      badge: {
        id: item.id,
        name: item.name,
        description: item.description,
        icon: item.icon,
        image_url: item.image_url || item.imageUrl,
        color: item.color,
        xp_required: item.xpRequired || item.xp_required || 0, // ✅ Mapping camelCase → snake_case
        criteria: item.criteria || {},
        rarity: item.rarity,
        is_active: item.is_active ?? item.isActive ?? true,
        sort_order: item.sort_order || item.sortOrder || 0,
        created_at: new Date(item.created_at || item.createdAt || Date.now()),
        updated_at: new Date(item.updated_at || item.updatedAt || Date.now())
      }
    };
  }

  /**
   * Mapper un badge disponible (available)
   */
  private mapBadge(item: any): Badge {
    return {
      id: item.id,
      name: item.name,
      description: item.description,
      icon: item.icon,
      image_url: item.image_url || item.imageUrl,
      color: item.color,
      xp_required: item.xpRequired || item.xp_required || 0, // ✅ Mapping camelCase → snake_case
      criteria: item.criteria || {},
      rarity: item.rarity,
      is_active: item.is_active ?? item.isActive ?? true,
      sort_order: item.sort_order || item.sortOrder || 0,
      created_at: new Date(item.created_at || item.createdAt || Date.now()),
      updated_at: new Date(item.updated_at || item.updatedAt || Date.now())
    };
  }

  /**
   * Mapper un UserBadge complet
   */
  private mapUserBadge(item: any): UserBadge {
    return {
      id: item.id,
      user_id: item.user_id || item.userId,
      badge_id: item.badge_id || item.badgeId || item.badge?.id,
      earned_at: new Date(item.earned_at || item.earnedAt),
      progress_data: item.progress_data || item.progressData,
      is_visible: item.is_visible ?? item.isVisible ?? true,
      badge: item.badge ? this.mapBadge(item.badge) : undefined
    };
  }

  // ===== UTILITIES =====

  getRarityColor(rarity: BadgeRarity): string {
    const colors: Record<BadgeRarity, string> = {
      common: '#9ca3af',
      rare: '#3b82f6',
      epic: '#8b5cf6',
      legendary: '#f59e0b'
    };
    return colors[rarity];
  }

  getRarityLabel(rarity: BadgeRarity): string {
    const labels: Record<BadgeRarity, string> = {
      common: 'Commun',
      rare: 'Rare',
      epic: 'Épique',
      legendary: 'Légendaire'
    };
    return labels[rarity];
  }
}
