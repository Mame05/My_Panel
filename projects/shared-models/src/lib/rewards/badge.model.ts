// projects/shared-models/src/lib/rewards/badge.model.ts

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
