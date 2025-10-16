// ================================================================
// MODELS - SURVEY ANALYSIS
// projects/admin-app/src/app/features/survey-analysis/models/survey-analysis.model.ts
// ================================================================

export enum AnalysisMode {
  AUTO = 'auto',
  MANUAL = 'manual'
}

export enum InsightType {
  SIMPLE = 'simple',
  COMPARATIVE = 'comparative',
  SORTED = 'sorted',
  STATISTICAL = 'statistical',
  TREND = 'trend'
}

export enum CommentStyle {
  SERIOUS = 'serious',
  FUN = 'fun',
  NEUTRAL = 'neutral',
  MOTIVATING = 'motivating',
  CRITICAL = 'critical'
}

export enum CrossVariable {
  NONE = 'none',
  GENDER = 'gender',
  COUNTRY = 'country',
  AGE = 'age',
  REGION = 'region',
  EDUCATION = 'education',
  PROFESSION = 'profession',
  PERIODICITY = 'periodicity'
}

export enum AnalysisSortBy {
  RECENT = 'recent',
  POPULAR = 'popular',
  TRENDING = 'trending',
  VIEWS = 'views'
}

// ===== INTERFACES =====

export interface SurveyAnalysis {
  id: number;
  surveyId: number;
  title: string;
  content: string;
  isPublished: boolean;
  aiGenerated: boolean;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  popularityScore: number;
  trendingScore: number;
  createdAt: string | Date;
  updatedAt: string | Date;
  publishedAt?: string | Date | null;
  survey?: {
    id: number;
    title: string;
    category?: {
      id: number;
      name: string;
      icon?: string;
    };
  };
  userHasLiked?: boolean;
  userHasCommented?: boolean;
}

export interface GenerateAnalysisDto {
  mode: AnalysisMode;
  surveyId: number;

  // Mode AUTO
  maxUniqueResponses?: number;
  analysisCount?: number;

  // Mode MANUAL
  questionIds?: number[];
  insightType?: InsightType;
  commentStyle?: CommentStyle;
  crossVariable?: CrossVariable;
}

export interface UpdateAnalysisDto {
  title?: string;
  content?: string;
  isPublished?: boolean;
}

export interface AnalysisFilters {
  search?: string;
  surveyId?: number;
  categoryId?: number;
  isPublished?: boolean;
  sortBy?: AnalysisSortBy;
  page?: number;
  limit?: number;
}

export interface AnalysisListResponse {
  data: SurveyAnalysis[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface GenerateAnalysisResponse {
  success: boolean;
  message: string;
  analysisCount: number;
  analyses: SurveyAnalysis[];
}

export interface AnalysisStats {
  total: number;
  published: number;
  draft: number;
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  avgViews: number;
  topAnalyses: SurveyAnalysis[];
}

export interface BulkOperationResponse {
  success: boolean;
  published?: number;
  deleted?: number;
  failed?: number;
}
