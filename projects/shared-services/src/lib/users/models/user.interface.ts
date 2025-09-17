// ================================================================
// USER INTERFACES & TYPES
// ================================================================
// Fichier: projects/shared-services/src/lib/users/models/user.interface.ts

export interface User {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  phone?: string;
  gender?: string;
  birth_date?: string;
  status: 'active' | 'inactive' | 'suspended' | 'banned';

  // Gamification
  level: number;
  xp: number;
  next_level_xp?: number;
  total_points: number;
  available_points: number;

  // Relations
  role?: {
    id: number;
    name: string;
    key: string;
  };
  country?: {
    id: number;
    name: string;
    short_name?: string;
  };

  // Stats
  surveys_completed?: number;
  badges_count?: number;
  referrals_count?: number;

  // Timestamps
  created_at: string;
  updated_at: string;
  last_login_at?: string;

  // Optionnel - peut être ajouté par le backend
  age?: number;
  is_verified?: boolean;
  premium?: boolean;
  verified?: boolean;
}

export interface UserStats {
  total_users: number;
  active_users: number;
  inactive_users?: number;
  banned_users?: number;
  new_users_today: number;
  new_users_week: number;
  new_users_month: number;

  by_status: {
    active: number;
    inactive: number;
    suspended: number;
    banned: number;
  };

  by_country: Array<{
    country: string;
    count: number;
    percentage?: number;
  }>;

  by_level: Array<{
    level: number;
    count: number;
    percentage?: number;
  }>;
}

export interface UsersResponse {
  users: User[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    hasNext?: boolean;
    hasPrev?: boolean;
  };
  filters?: {
    applied: any;
    available?: {
      statuses: string[];
      roles: Array<{ key: string; name: string }>;
      countries: Array<{ id: number; name: string }>;
    };
  };
}

export interface UserSession {
  id: number;
  user_id?: number;
  ip_address: string;
  device_type?: string;
  browser?: string;
  os?: string;
  country?: string;
  city?: string;
  is_active: boolean;
  is_current?: boolean;
  login_at: string;
  last_activity: string;
  expires_at?: string;
}

export interface UserBadge {
  id: number;
  badge_id: number;
  badge: {
    id: number;
    name: string;
    description: string;
    icon: string;
    type: string;
    points: number;
  };
  earned_at: string;
}

export interface UserSurveyHistory {
  id: number;
  survey_id: number;
  survey: {
    id: number;
    title: string;
    points: number;
    status: string;
  };
  completed_at: string;
  points_earned: number;
  time_spent: number; // en secondes
  quality_score?: number;
}

export interface UserPaymentHistory {
  id: number;
  amount: number;
  points_used: number;
  method: string;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  reference?: string;
  requested_at: string;
  processed_at?: string;
  paid_at?: string;
  notes?: string;
}

// Réponses API
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  errors?: any;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: {
    current_page: number;
    total_pages: number;
    total_items: number;
    items_per_page: number;
    has_next: boolean;
    has_previous: boolean;
  };
}

// Types pour les statistiques du dashboard
export interface DashboardStats {
  users: UserStats;
  surveys?: {
    total: number;
    active: number;
    completed_today: number;
  };
  payments?: {
    pending: number;
    approved: number;
    total_amount: number;
  };
  activity?: {
    online_now: number;
    active_today: number;
    active_week: number;
  };
}

export interface UserStatsResponse {
  overview: {
    total_users: number;
    active_users: number;
    banned_users: number;
    inactive_users: number;
    new_users_last_30_days: number;
    activity_rate: number;
  };
  countries: Array<{
    country_id: number;
    count: number;
  }>;
  status_distribution: Array<{
    status: string;
    count: number;
    percentage: number;
  }>;
  role_distribution: Array<{
    role_id: number;
    count: number;
  }>;
}
