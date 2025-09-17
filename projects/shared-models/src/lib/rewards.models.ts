// projects/shared-models/src/lib/rewards.models.ts
export interface Badge {
  id: number;
  name: string;
  description: string;
  icon: string;
  category: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  conditions: any; // JSON conditions
  reward: number;
  isActive: boolean;
  createdAt: string;
}

export interface UserBadge {
  id: number;
  badgeId: number;
  userId: number;
  badge: Badge;
  earnedAt: string;
  progress?: number;
}

export interface PointsTransaction {
  id: number;
  userId: number;
  type: 'earn' | 'spend' | 'bonus' | 'penalty';
  amount: number;
  source: string;
  sourceId?: number;
  description: string;
  createdAt: string;
}
