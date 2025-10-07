// ================================================================
// SURVEY DTOs
// ================================================================
// Fichier: projects/shared-services/src/lib/surveys/dto/index.ts

// ================================================================
// QUERY DTOs
// ================================================================

export interface SurveyQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'draft' | 'active' | 'paused' | 'completed' | 'archived';
  category_id?: number; // ✅ CHANGÉ: category_id au lieu de category
  creator_id?: number;
  sort?: 'created_at' | 'updated_at' | 'title' | 'completion_rate' | 'current_participants';
  order?: 'asc' | 'desc';
  date_from?: string;
  date_to?: string;
  has_responses?: boolean;
  // ❌ SUPPRIMER priority_min si non utilisé
}

// ================================================================
// CREATE/UPDATE DTOs
// ================================================================

export interface CreateSurveyDto {
  // ❌ SUPPRIMER title et description (extraits de definition côté backend)
  definition: any; // SurveyJS JSON structure (contient title et description)
  target_criteria?: TargetingCriteriaDto;
  max_participants?: number;
  xp_reward?: number;
  points_reward?: number;
  estimated_duration?: number;
  category_id?: number; // ✅ CHANGÉ: category_id au lieu de category
  tags?: string[];
  // ❌ SUPPRIMER priority
  expires_at?: string;
}


export interface UpdateSurveyDto {
  // ❌ SUPPRIMER title et description
  definition?: any;
  target_criteria?: TargetingCriteriaDto;
  max_participants?: number;
  xp_reward?: number;
  points_reward?: number;
  status?: 'draft' | 'active' | 'paused' | 'completed' | 'archived';
  estimated_duration?: number;
  category_id?: number; // ✅ CHANGÉ: category_id au lieu de category
  tags?: string[];
  // ❌ SUPPRIMER priority
  expires_at?: string;
  published_at?: string;
}


// ================================================================
// SURVEY RESPONSE DTOs
// ================================================================

export interface CreateSurveyResponseDto {
  response_data: any; // SurveyJS response format
  completion_percent?: number;
  session_data?: any;
  device_info?: any;
}

export interface UpdateSurveyResponseDto {
  response_data?: any;
  completion_percent?: number;
  session_data?: any;
  status?: 'in_progress' | 'completed' | 'abandoned';
}

// ================================================================
// TARGETING DTOs
// ================================================================

export interface TargetingCriteriaDto {
  demographic_filters?: {
    countries?: number[];        // ✅ IDs
    regions?: number[];          // ✅ IDs
    city_ids?: number[];         // ✅ IDs
    age_min?: number;
    age_max?: number;
    genders?: string[];          // M, F, O
    education_levels?: string[]; // ✅ Keys: bachelor, master, phd
    professions?: string[];      // ✅ Keys: student, teacher, engineer
  };
  behavioral_filters?: {
    min_level?: number;
    max_level?: number;
    // ❌ SUPPRIMER si non utilisés dans votre formulaire
    // min_surveys_completed?: number;
    // last_active_days?: number;
  };
  exclusion_filters?: {
    exclude_user_ids?: number[];
    exclude_previous_participants?: boolean;
    exclude_quality_threshold?: number;
  };
}

// ================================================================
// SOCIAL INTERACTION DTOs
// ================================================================

export interface CommentDto {
  content: string;
  parent_id?: number;
}

export interface ShareDto {
  platform: 'facebook' | 'twitter' | 'whatsapp' | 'linkedin' | 'email' | 'link';
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}

// ================================================================
// ANALYTICS DTOs
// ================================================================

export interface AnalyticsFilterDto {
  date_from?: string;
  date_to?: string;
  include_demographics?: boolean;
  include_quality_metrics?: boolean;
  include_temporal_data?: boolean;
  include_device_data?: boolean;
}

export interface ExportFilterDto {
  format: 'json' | 'csv' | 'xlsx';
  include_user_info?: boolean;
  include_analytics?: boolean;
  date_from?: string;
  date_to?: string;
  quality_threshold?: number;
  status_filter?: 'completed' | 'all';
}

// ================================================================
// BULK OPERATIONS DTOs
// ================================================================

export interface BulkSurveyActionDto {
  survey_ids: number[];
  action: 'publish' | 'pause' | 'archive' | 'delete';
  reason?: string;
}

export interface BulkUpdateSurveyDto {
  survey_ids: number[];
  updates: {
    status?: 'draft' | 'active' | 'paused' | 'completed' | 'archived';
    category?: string;
    priority?: number;
    expires_at?: string;
  };
}

// ================================================================
// NOTIFICATION DTOs
// ================================================================

export interface SurveyNotificationDto {
  survey_ids: number[];
  message: string;
  send_to: 'eligible_users' | 'all_users' | 'specific_users';
  user_ids?: number[];
  schedule_at?: string;
}

// ================================================================
// TEMPLATE DTOs
// ================================================================

export interface SurveyTemplateDto {
  name: string;
  description?: string;
  category: string;
  definition: any; // SurveyJS template
  default_rewards?: {
    xp_reward: number;
    points_reward: number;
  };
  tags?: string[];
}

// ================================================================
// VALIDATION DTOs
// ================================================================

export interface SurveyValidationDto {
  definition: any; // SurveyJS definition to validate
  check_logic?: boolean;
  check_accessibility?: boolean;
  check_performance?: boolean;
}

export interface ValidationResult {
  is_valid: boolean;
  errors: Array<{
    field: string;
    message: string;
    severity: 'error' | 'warning' | 'info';
  }>;
  warnings: Array<{
    field: string;
    message: string;
    suggestion?: string;
  }>;
  estimated_duration?: number;
  complexity_score?: number;
}
