// projects/shared-models/src/lib/auth.models.ts
export interface User {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  phone?: string;
  gender?: string;
  birth_date?: string;
  profession?: string;
  education_level?: string;
  profile_data?: any;

  // Gamification
  xp: number;
  level: number;
  next_level_xp: number;
  total_points: number;
  available_points: number;

  // Status & Verification
  status: 'active' | 'inactive' | 'suspended' | 'banned';
  email_verified: boolean;
  phone_verified: boolean;

  // Location
  country_id?: number;
  city?: string;
  country?: Country;

  // Referral
  parent_user_id?: number;
  referral_code?: string;

  // Preferences
  language: string;
  timezone: string;
  notification_prefs?: any;

  // Security
  is_verified_account: boolean;
  verification_level: 'basic' | 'phone' | 'document' | 'manual';
  fraud_score: number;
  last_password_change?: string;
  failed_login_attempts: number;
  account_locked_until?: string;
  two_factor_enabled: boolean;

  // RBAC
  role_id?: number;
  role?: UserRole;

  // Timestamps
  created_at: string;
  updated_at: string;
  last_login_at?: string;
}

export interface UserRole {
  id: number;
  name: string;
  key: string;
  description?: string;
  is_active: boolean;
  priority: number;
}

export interface Permission {
  id: number;
  name: string;
  key: string;
  resource: string;
  description?: string;
  is_active: boolean;
}

export interface RolePermission {
  id: number;
  role_id: number;
  permission_id: number;
  can_create: boolean;
  can_read: boolean;
  can_update: boolean;
  can_delete: boolean;
  can_export: boolean;
  can_approve: boolean;
  can_publish: boolean;
  constraints?: any;
  is_active: boolean;
  role?: UserRole;
  permission?: Permission;
}

export interface LoginRequest {
  login: string;  // Email OU téléphone
  password: string;
}

export interface RegisterRequest {
  firstname: string;
  lastname: string;
  email: string;
  phone?: string;
  password: string;
  confirmPassword: string;
  gender?: 'male' | 'female' | 'other';
  birthDate?: string;
  countryId?: number;
  city?: string;
  referralCode?: string;
  acceptTerms: boolean;
}

export interface LoginResponse {
  message: string;
  user: User;
  tokens: {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  };
  fraudScore?: number;
  isFirstLogin?: boolean;
}

export interface UserStats {
  xp: number;
  level: number;
  nextLevelXp: number;
  availablePoints: number;
  totalPoints: number;
  surveysCompleted: number;
  badgesCount: number;
  referralsCount: number;
  globalRank?: number;
  joinedDate: string;
  lastLoginDate?: string;
}

export interface UserSession {
  id: number;
  user_id: number;
  token_id: string;
  ip_address: string;
  user_agent: string;
  device_type?: string;
  browser?: string;
  os?: string;
  device_id?: string;
  country?: string;
  city?: string;
  coordinates?: any;
  is_active: boolean;
  login_at: string;
  last_activity: string;
  logout_at?: string;
  is_suspicious: boolean;
  risk_score: number;
  security_notes?: string;
}

export interface SecurityEvent {
  id: number;
  user_id?: number;
  event_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  ip_address: string;
  user_agent?: string;
  request_data?: any;
  description: string;
  metadata?: any;
  is_resolved: boolean;
  resolved_by?: number;
  resolved_at?: string;
  created_at: string;
}

export interface Country {
  id: number;
  code?: string;
  name: string;
  short_name?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
