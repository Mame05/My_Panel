// projects/shared-models/src/public-api.ts
export * from './lib/auth.models';
export * from './lib/survey.models';
export * from './lib/social.models';

export * from './lib/payment.models';
export * from './lib/api.models';


// ===== REWARDS / BADGES =====
export * from './lib/rewards/badge.model';

export type { BadgeRarity, Badge, UserBadge, UserBadgesResponse } from './lib/rewards/badge.model';
