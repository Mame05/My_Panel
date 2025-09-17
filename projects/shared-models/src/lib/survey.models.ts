// projects/shared-models/src/lib/survey.models.ts
import {User} from './auth.models';

export interface Survey {
  id: number;
  title: string;
  description?: string;
  definition: any; // Structure SurveyJS complète
  version: number;
  target_criteria?: any;
  max_participants: number;
  current_participants: number;
  xp_reward: number;
  points_reward: number;
  status: 'draft' | 'active' | 'paused' | 'completed' | 'archived';
  published_at?: string;
  expires_at?: string;
  estimated_duration?: number; // en minutes
  category?: string;
  tags: string[];
  priority: number;
  view_count: number;
  completion_rate: number;
  avg_duration: number;
  created_by: number;
  creator?: User;
  created_at: string;
  updated_at: string;
  legacy_id?: number;
}

export interface UserSurvey {
  id: number;
  user_id: number;
  survey_id: number;
  status: 'in_progress' | 'completed' | 'abandoned';
  response_data?: any;
  completion_percent: number;
  session_data?: any;
  ip_address?: string;
  user_agent?: string;
  device_info?: any;
  started_at: string;
  completed_at?: string;
  duration_seconds?: number;
  is_valid: boolean;
  quality_score?: number;
  validation_notes?: string;
  xp_awarded: number;
  points_awarded: number;
  bonus_applied?: any;
  user?: User;
  survey?: Survey;
}

export interface SurveyAnalysis {
  id: number;
  survey_id: number;
  title: string;
  content: string;
  ai_generated: boolean;
  is_published: boolean;
  view_count: number;
  like_count: number;
  comment_count: number;
  share_count: number;
  popularity_score: number;
  trending_score: number;
  created_at: string;
  updated_at: string;
  published_at?: string;
  survey?: Survey;
}
