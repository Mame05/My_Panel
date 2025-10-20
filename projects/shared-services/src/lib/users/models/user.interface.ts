// ================================================================
// USER INTERFACES & TYPES - Version Fusionnée Complète
// projects/shared-services/src/lib/users/models/user.interface.ts
// ================================================================

// ==========================================
// INTERFACES RELATIONNELLES DÉTAILLÉES
// ==========================================

export interface Country {
  id: number;
  code?: string;
  name: string;
  short_name?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Region {
  id: number;
  code: string;
  name: string;
  country_id: number;
  country?: Country;
  is_capital?: boolean;
  is_urban?: boolean;
  population?: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface City {
  id: number;
  code: string;
  name: string;
  region_id: number;
  region?: Region;
  population?: number;
  is_major?: boolean;
  latitude?: number;
  longitude?: number;
  postal_code?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Profession {
  id: number;
  key: string;
  name: string;
  icon?: string;
  category?: string;
  is_active?: boolean;
  sort_order?: number;
  created_at?: string;
  updated_at?: string;
}

export interface EducationLevel {
  id: number;
  key: string;
  name: string;
  level: number;
  icon?: string;
  is_active?: boolean;
  sort_order?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Role {
  id: number;
  name: string;
  description?: string;
  key: string;
  is_active?: boolean;
  priority?: number;
  created_at?: string;
  updated_at?: string;
}

// ==========================================
// USER INTERFACE PRINCIPALE
// ==========================================

export interface User {
  // Identité de base
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  phone?: string;

  // Profil personnel
  gender?: string;
  birth_date?: string; // Format ISO: "1990-12-25"
  address?: string;
  city?: string; // Champ texte libre (différent de city_ref)

  // IDs des relations
  profession_id?: number;
  education_level_id?: number;
  country_id?: number;
  region_id?: number;
  city_id?: number; // ID de la city_ref
  role_id?: number;
  parent_user_id?: number; // ID du parrain

  // Relations peuplées (inline pour compatibilité)
  role?: {
    id: number;
    name: string;
    key: string;
    description?: string;
  };
  country?: {
    id: number;
    name: string;
    short_name?: string;
    code?: string;
  };

  // Relations détaillées (optionnelles, si backend les inclut)
  profession?: Profession;
  education_level?: EducationLevel;
  region?: Region;
  city_ref?: City; // Relation avec la table cities
  parent_user?: Partial<User>; // Parrain
  role_full?: Role; // Version complète du rôle

  // Données complémentaires (JSON)
  profile_data?: any;

  // Gamification
  level: number;
  xp: number;
  next_level_xp: number;
  total_points: number;
  available_points: number;

  // Statuts
  status: 'active' | 'inactive' | 'suspended' | 'banned';
  email_verified: boolean;
  phone_verified: boolean;

  // Parrainage
  referral_code?: string;

  // Préférences
  language?: string; // "fr", "en", etc.
  timezone?: string; // "Africa/Dakar"
  notification_prefs?: any;

  // Timestamps
  created_at: string;
  updated_at: string;
  last_login_at?: string;

  // Sécurité (Admin uniquement)
  failed_login_attempts?: number;
  account_locked_until?: string;
  two_factor_enabled?: boolean;
  last_password_change?: string;
  phone_verified_at?: string;
  email_verified_at?: string;

  // Compteurs calculés (optionnels)
  surveys_completed?: number;
  badges_count?: number;
  referrals_count?: number;

  // Champs optionnels supplémentaires
  age?: number;
  is_verified?: boolean;
  premium?: boolean;
  verified?: boolean; // Alias de is_verified
}

// ==========================================
// PROFIL PUBLIC
// ==========================================

export interface UserPublicProfile {
  id: number;
  firstname: string;
  lastname: string;
  level: number;
  xp: number;
  badges_count?: number;
  created_at: string;
}

// ==========================================
// SESSIONS
// ==========================================

export interface UserSession {
  id: number;
  user_id?: number;
  token_id?: string;
  ip_address: string;
  user_agent?: string;
  device_type?: string;
  browser?: string;
  os?: string;
  device_id?: string;
  country?: string;
  city?: string;
  coordinates?: any;
  is_active: boolean;
  is_current?: boolean;
  login_at: string;
  last_activity: string;
  logout_at?: string;
  expires_at?: string;
  is_suspicious?: boolean;
  risk_score?: number;
  security_notes?: string;
}

// ==========================================
// BADGES
// ==========================================

export interface UserBadge {
  id: number;
  user_id?: number;
  badge_id: number;
  badge?: {
    id: number;
    name: string;
    description: string;
    icon: string;
    image_url?: string;
    color?: string;
    type?: string;
    points?: number;
    rarity?: string;
    xp_required?: number;
  };
  earned_at: string;
  progress_data?: any;
  is_visible?: boolean;
}

// ==========================================
// HISTORIQUES
// ==========================================

export interface UserSurveyHistory {
  id: number;
  user_id?: number;
  survey_id: number;
  survey?: {
    id: number;
    title: string;
    points?: number;
    xp_reward?: number;
    status: string;
  };
  status?: string;
  completed_at?: string;
  started_at?: string;
  duration_seconds?: number;
  points_earned?: number;
  xp_awarded?: number;
  time_spent?: number; // en secondes
  quality_score?: number;
  is_valid?: boolean;
}

export interface UserPaymentHistory {
  id: number;
  user_id?: number;
  payment_method_id?: number;
  amount: number;
  amount_requested?: number;
  amount_final?: number;
  fees?: number;
  points_used?: number;
  method?: string;
  payment_method?: {
    id: number;
    name: string;
    type: string;
  };
  status: 'pending' | 'approved' | 'rejected' | 'paid' | 'processing' | 'failed';
  reference?: string;
  external_ref?: string;
  recipient_info?: any;
  failure_reason?: string;
  requested_at: string;
  processed_at?: string;
  completed_at?: string;
  paid_at?: string;
  notes?: string;
}

// ==========================================
// STATISTIQUES
// ==========================================

export interface UserStats {
  total_users: number;
  active_users: number;
  inactive_users: number;
  banned_users: number;
  suspended_users?: number;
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
    country_id?: number;
    count: number;
    percentage?: number;
  }>;

  by_level: Array<{
    level: number;
    count: number;
    percentage?: number;
  }>;
}

export interface UserStatsResponse {
  overview: {
    total_users: number;
    active_users: number;
    banned_users: number;
    inactive_users: number;
    suspended_users?: number;
    new_users_last_30_days: number;
    activity_rate?: number;
  };
  countries: Array<{
    country_id: number;
    count: number;
  }>;
  status_distribution: Array<{
    status: string;
    count: number;
    percentage?: number;
  }>;
  role_distribution?: Array<{
    role_id: number;
    count: number;
  }>;
}

// ==========================================
// RÉPONSES API
// ==========================================

export interface UsersResponse {
  users: User[];
  pagination: {
    page?: number;
    current_page?: number;
    limit?: number;
    items_per_page?: number;
    total: number;
    total_items?: number;
    pages?: number;
    total_pages?: number;
    hasNext?: boolean;
    hasPrev?: boolean;
    has_next?: boolean;
    has_previous?: boolean;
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

// ==========================================
// DASHBOARD
// ==========================================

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

// ==========================================
// DTOs & QUERY PARAMS
// ==========================================

export interface UserQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'active' | 'inactive' | 'suspended' | 'banned';
  role?: string;
  region?: string;
  country?: string;
  profession?: string;
  education?: string;
  sort?: 'created_at' | 'xp' | 'level' | 'firstname' | 'lastname';
  order?: 'asc' | 'desc';
}

export interface UpdateUserDto {
  firstname?: string;
  lastname?: string;
  email?: string;
  phone?: string;
  gender?: string;
  birth_date?: string;
  city?: string;
  address?: string;
  country_id?: number;
  region_id?: number;
  city_id?: number;
  profession_id?: number;
  education_level_id?: number;
  language?: string;
  timezone?: string;
  notification_prefs?: any;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface UpdateUserStatusDto {
  status: 'active' | 'inactive' | 'suspended' | 'banned';
  reason?: string;
}
