// ================================================================
// SURVEY INTERFACES & TYPES - VERSION CORRIGÉE
// ================================================================
// Fichier: projects/shared-services/src/lib/surveys/models/survey.interface.ts

export interface Survey {
  id: number;
  title: string;        // ✅ Extrait de definition côté backend
  description?: string; // ✅ Extrait de definition côté backend

  // SurveyJS Definition
  definition: any;
  version: number;

  // ✅ Images de couverture
  cover_image_url?: string | null;
  cover_image_public_id?: string | null;
  cover_image_metadata?: {
    width: number;
    height: number;
    format: string;
    size: number;
    uploadedAt: string;
  } | null;

  // Targeting & Limits
  target_criteria: any;
  max_participants: number;
  current_participants: number;
  completed_participants?: number;
  in_progress_participants?: number;
  abandoned_participants?: number;

  // Rewards
  xp_reward: number;
  points_reward: number;

  // Status & Dates
  status: SurveyStatus;
  published_at?: string;
  expires_at?: string;

  // Metadata
  estimated_duration?: number;
  category_id?: number;
  category?: {
    id: number;
    key: string;
    name: string;
    icon?: string;
    color?: string;
  };
  tags: string[];
  priority: number;

  // Analytics
  view_count: number;
  completion_rate: number;
  avg_duration: number;
  like_count?: number;
  comment_count?: number;
  share_count?: number;

  // Creator
  created_by: number;
  creator?: {
    id: number;
    firstname: string;
    lastname: string;
    email?: string;
  };

  // Timestamps
  created_at: string;
  updated_at: string;

  // Relations count
  _count?: {
    user_surveys: number;
    comments?: number;
    likes?: number;
    shares?: number;
  };
}

export enum SurveyStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  ARCHIVED = 'archived'
}

export interface SurveysResponse {
  data: Survey[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext?: boolean;
    hasPrev?: boolean;
  };
  filters?: {
    applied: any;
    available?: {
      statuses: SurveyStatus[];
      categories: string[];
      creators: Array<{ id: number; name: string }>;
    };
  };
}

/**
 * ✅ INTERFACE CORRIGÉE : Stats des sondages
 * Ajout de completed_responses, in_progress_responses, abandoned_responses
 */
export interface SurveyStats {
  // Compteurs de sondages par statut
  total_surveys: number;
  active_surveys: number;
  draft_surveys: number;
  completed_surveys: number;
  paused_surveys: number;  // ✅ AJOUTÉ

  // ✅ CORRECTION : Séparer les types de réponses
  total_responses: number;        // Total de toutes les participations (completed + in_progress + abandoned)
  completed_responses: number;    // ✅ AJOUTÉ - Réponses complétées uniquement (status = 'completed')
  in_progress_responses: number;  // ✅ AJOUTÉ - Réponses en cours (status = 'in_progress')
  abandoned_responses: number;    // ✅ AJOUTÉ - Réponses abandonnées (status = 'abandoned')

  // Taux de complétion moyen
  avg_completion_rate: number;

  // ✅ AJOUT : Points distribués
  total_points_distributed?: number;  // ← AJOUTÉ

  // Répartition par statut
  by_status: {
    draft: number;
    active: number;
    paused: number;
    completed: number;
    archived: number;
  };

  // Répartition par catégorie
  by_category: Array<{
    category: string;
    count: number;
    percentage?: number;
  }>;

  // Activité récente
  recent_activity: {
    surveys_created_today: number;
    surveys_created_week: number;
    surveys_created_month: number;
    responses_today: number;
    responses_week: number;
  };
}

// ================================================================
// SURVEY RESPONSE INTERFACES
// ================================================================

export interface UserSurvey {
  id: number;
  user_id: number;
  survey_id: number;

  // Status
  status: UserSurveyStatus;

  // Response data (SurveyJS format)
  response_data?: any;
  completion_percent: number;

  // Session tracking
  session_data: any;
  ip_address?: string;
  user_agent?: string;
  device_info: any;

  // Timing
  started_at: string;
  completed_at?: string;
  duration_seconds?: number;

  // Validation & Quality
  is_valid: boolean;
  quality_score?: number;
  validation_notes?: string;

  // Rewards tracking
  xp_awarded: number;
  points_awarded: number;
  bonus_applied: any;

  // Relations
  user?: {
    id: number;
    firstname: string;
    lastname: string;
    email: string;
  };
  survey?: Survey;
}

export enum UserSurveyStatus {
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  ABANDONED = 'abandoned'
}

export interface SurveyResponse {
  id: number;
  survey_id: number;
  user_id: number;
  response_data: any; // SurveyJS response format
  status: UserSurveyStatus;
  completed_at?: string;
  quality_score?: number;
}

// ================================================================
// SURVEY ANALYTICS INTERFACES
// ================================================================

export interface SurveyAnalytics {
  survey_id: number;
  overview: {
    total_views: number;
    total_started: number;
    total_completed: number;
    total_abandoned: number;
    completion_rate: number;
    avg_completion_time: number; // en minutes
    bounce_rate: number;
  };

  demographics: {
    gender: Array<{
      category: string;
      count: number;
      percentage: number;
    }>;
    age_groups: Array<{
      category: string;
      count: number;
      percentage: number;
    }>;
    countries: Array<{
      category: string;
      count: number;
      percentage: number;
    }>;
  };

  quality_metrics: {
    avg_quality_score: number;
    quality_distribution: Array<{
      score_range: string;
      count: number;
      percentage: number;
    }>;
    validation_issues: Array<{
      issue_type: string;
      count: number;
    }>;
  };

  temporal_data: {
    responses_by_day: Array<{
      date: string;
      started: number;
      completed: number;
    }>;
    responses_by_hour: Array<{
      hour: number;
      count: number;
    }>;
  };

  devices_and_browsers?: {
    device_types: Array<{
      type: string;
      count: number;
      completion_rate: number;
    }>;
    browsers: Array<{
      browser: string;
      count: number;
      avg_duration: number;
    }>;
  };
}

// ================================================================
// TARGETING & ELIGIBILITY INTERFACES
// ================================================================

export interface TargetingCriteria {
  demographic_filters?: {
    countries?: string[];
    regions?: number[];        // ✅ AJOUTÉ - IDs des régions
    city_ids?: number[];       // ✅ AJOUTÉ - IDs des villes
    cities?: string[];         // ✅ GARDÉ pour compatibilité
    age_min?: number;
    age_max?: number;
    genders?: string[];
    education_levels?: string[];
    professions?: string[];
  };

  behavioral_filters?: {
    min_level?: number;
    max_level?: number;
    min_surveys_completed?: number;
    last_active_days?: number;
  };

  exclusion_filters?: {
    exclude_user_ids?: number[];
    exclude_previous_participants?: boolean;
    exclude_quality_threshold?: number;
  };

  advanced_filters?: {
    custom_criteria?: any;
    sql_conditions?: string;
  };

  previous_responses?: Array<{
    survey_id: number;
    question_key: string;
    operator: 'equals' | 'contains' | 'in';
    value: any;
  }>;
}

export interface EligibilityCheck {
  eligible: boolean;
  reasons?: string[];
  estimated_duration?: number;
  rewards_preview?: {
    xp: number;
    points: number;
  };
}

// ================================================================
// SOCIAL FEATURES INTERFACES
// ================================================================

export interface SurveyComment {
  id: number;
  user_id: number;
  survey_id: number;
  content: string;
  parent_id?: number;
  depth: number;
  is_approved: boolean;
  is_flagged: boolean;
  like_count: number;
  reply_count: number;
  created_at: string;
  updated_at: string;

  user: {
    id: number;
    firstname: string;
    lastname: string;
  };
  replies?: SurveyComment[];
}

export interface SurveyLike {
  id: number;
  user_id: number;
  survey_id: number;
  created_at: string;
}

export interface SurveyShare {
  id: number;
  user_id: number;
  survey_id: number;
  platform?: string;
  utm_source?: string;
  created_at: string;
}

// ================================================================
// API RESPONSE TYPES
// ================================================================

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

// ================================================================
// EXPORT DATA INTERFACES
// ================================================================

export interface SurveyExportData {
  format: 'json' | 'csv' | 'xlsx';
  survey: Survey;
  responses: Array<{
    user_id: number;
    user_info: {
      firstname: string;
      lastname: string;
      email: string;
      gender?: string;
      age?: number;
      country?: string;
    };
    response_data: any;
    metadata: {
      started_at: string;
      completed_at?: string;
      duration_seconds?: number;
      quality_score?: number;
    };
  }>;
  analytics: SurveyAnalytics;
  export_metadata: {
    exported_at: string;
    exported_by: string;
    total_responses: number;
    filters_applied?: any;
  };
}

/**
 * ✅ Interface pour les sondages enrichis avec métriques calculées
 */
export interface SurveyEnriched extends Survey {
  // Participants
  estimated_eligible_count: number;
  participation_rate: number;
  completion_rate: number;  // ✅ AJOUTÉ - Taux de complétion (completed / started)
  is_on_track: boolean;
  needs_boost: boolean;

  // Budget
  budget_spent: number;
  budget_realistic_max: number;
  budget_technical_max: number;
  budget_usage_rate: number;
  budget_efficiency: number;

  // Performance
  targeting_effectiveness: number;
  days_to_target: number | null;
  participants_per_day: number;

  // Métriques additionnelles
  abandonment_rate?: number;
  health_score?: number;
  performance_status: 'excellent' | 'good' | 'needs-attention' | 'critical';
}

/**
 * ✅ Réponse pour les sondages enrichis
 */
export interface EnrichedSurveysResponse {
  success: boolean;
  message: string;
  data: SurveyEnriched[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: {
    total_surveys: number;
    total_participants: number;
    total_eligible: number;
    total_budget_spent: number;
    total_budget_realistic: number;
    avg_participation_rate: number;
    surveys_needing_boost: number;
  };
}
