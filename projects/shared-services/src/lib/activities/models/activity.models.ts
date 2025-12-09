// src/app/features/activities/models/activity.models.ts
// ================================================================
// INTERFACES TYPESCRIPT - Module Activity
// ================================================================

// ================================================================
// ENUMS
// ================================================================

export enum ActivityType {
  QUIZ = 'quiz',
  VOTE = 'vote',
  DEBATE = 'debate',
}

export enum ActivityStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  PAUSED = 'paused',
  CLOSED = 'closed',
  ARCHIVED = 'archived',
}

// ================================================================
// INTERFACES PRINCIPALES
// ================================================================

/**
 * Option de réponse (quiz/vote)
 */
export interface ActivityOption {
  text: string;
  imageUrl?: string;
  isCorrect?: boolean;
  points?: number;
}

/**
 * Question de quiz
 */
export interface QuizQuestion {
  question: string;
  imageUrl?: string;
  options: ActivityOption[];
  timeLimit?: number;
  points?: number;
}

/**
 * Contenu d'une activité (structure JSON)
 */
export interface ActivityContent {
  // Quiz
  questions?: QuizQuestion[];
  estimatedDuration?: number;

  // Vote
  options?: ActivityOption[];

  // Debate
  topic?: string;
  positions?: ActivityOption[];

  // Commun
  tags?: string[];
}

/**
 * Statistiques d'une activité
 */
export interface ActivityStats {
  views: number;
  likes: number;
  comments: number;
  shares: number;
}

/**
 * Créateur d'une activité
 */
export interface ActivityCreator {
  id: number;
  name: string;
  avatar?: string;
}

/**
 * Activité complète
 */
export interface Activity {
  id: number;
  type: ActivityType;
  title: string;
  description?: string;
  content: ActivityContent;
  coverImage?: {
    url: string;
    publicId?: string;
  };
  points: number;
  xp: number;
  status: ActivityStatus;
  publishedAt?: string;
  expiresAt?: string;
  maxParticipants: number;
  currentParticipants: number;
  stats: ActivityStats;
  creator?: ActivityCreator;
  createdAt: string;
  updatedAt: string;
}

// ================================================================
// PARTICIPATION
// ================================================================

/**
 * Réponse à une question de quiz
 */
export interface QuizAnswer {
  questionIndex: number;
  selectedOptionIndex: number;
  responseTimeMs?: number;
}

/**
 * Soumission de vote
 */
export interface VoteSubmission {
  selectedOptionIndex: number;
}

/**
 * Soumission de débat
 */
export interface DebateSubmission {
  positionIndex: number;
  argument?: string;
}

/**
 * DTO pour participer à une activité
 */
export interface ParticipateActivityDto {
  quizAnswers?: QuizAnswer[];
  voteSubmission?: VoteSubmission;
  debateSubmission?: DebateSubmission;
  totalTimeSeconds?: number;
  metadata?: Record<string, any>;
}

/**
 * Récompenses reçues
 */
export interface ActivityRewards {
  xp: number;
  xpBase: number;
  points: number;
  pointsBase: number;
  bonusMultiplier: number;
  leveledUp: boolean;
  oldLevel: number;
  newLevel: number;
  badgesUnlocked?: any[];
}

/**
 * Résultat de participation
 */
export interface ParticipationResult {
  id: number;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  completedAt: string;
}

/**
 * Réponse API participation
 */
export interface ParticipateResponse {
  success: boolean;
  participation: ParticipationResult;
  rewards: ActivityRewards;
  message: string;
}

/**
 * Participation existante
 */
export interface UserParticipation {
  id: number;
  score: number;
  correctAnswers?: number;
  totalQuestions?: number;
  timeSpent?: number;
  pointsAwarded: number;
  xpAwarded: number;
  completedAt: string;
}

// ================================================================
// STATISTIQUES
// ================================================================

/**
 * Distribution des scores (quiz)
 */
export interface ScoreDistribution {
  excellent: number;
  good: number;
  average: number;
  poor: number;
}

/**
 * Distribution des options (vote/débat)
 */
export interface OptionDistribution {
  index: number;
  text: string;
  count: number;
  percentage: number;
}

/**
 * Stats complètes d'une activité
 */
export interface ActivityStatistics {
  activityId: number;
  type: ActivityType;
  totalParticipants: number;
  completedCount: number;
  avgScore: number;
  avgTimeSeconds: number;
  scoreDistribution?: ScoreDistribution;
  optionDistribution?: OptionDistribution[];
}

// ================================================================
// REQUÊTES API
// ================================================================

/**
 * Paramètres de requête liste
 */
export interface ActivityQueryParams {
  page?: number;
  limit?: number;
  type?: ActivityType;
  status?: ActivityStatus;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  activeOnly?: boolean;
}

/**
 * Métadonnées de pagination
 */
export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Réponse paginée
 */
export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  meta: PaginationMeta;
}

/**
 * Réponse simple
 */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

// ================================================================
// ÉTAT LOCAL (Quiz Player)
// ================================================================

/**
 * État du quiz en cours
 */
export interface QuizState {
  currentQuestionIndex: number;
  answers: QuizAnswer[];
  startTime: number;
  questionStartTime: number;
  isCompleted: boolean;
}

/**
 * Résultat détaillé d'une question
 */
export interface QuestionResult {
  questionIndex: number;
  question: string;
  selectedOption: string;
  correctOption: string;
  isCorrect: boolean;
  responseTimeMs: number;
}
