// ================================================================
// SURVEYS SERVICE
// ================================================================
// Fichier: projects/shared-services/src/lib/surveys/surveys.service.ts

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import {
  Survey,
  SurveyStats,
  SurveysResponse,
  SurveyAnalytics,
  UserSurvey,
  EligibilityCheck,
  SurveyComment,
  SurveyExportData,
  EnrichedSurveysResponse, SurveyEnriched
} from './models/survey.interface';

import {
  SurveyQueryParams,
  CreateSurveyDto,
  UpdateSurveyDto,
  CreateSurveyResponseDto,
  TargetingCriteriaDto,
  CommentDto,
  ShareDto,
  AnalyticsFilterDto,
  ExportFilterDto,
  BulkSurveyActionDto,
  ValidationResult,
  SurveyValidationDto
} from './dto';

import { environment } from '@env/admin';

/**
 * 📊 Interface pour les options d'export matriciel
 */
export interface PanelistMatrixExportOptions {
  survey_ids?: number[];
  format?: 'xlsx' | 'csv' | 'json';
  completed_only?: boolean;
  include_demographics?: boolean;
}

/**
 * 📊 Interface pour les infos de prévisualisation
 */
export interface PanelistMatrixExportInfo {
  surveys: {
    id: number;
    title: string;
    response_count: number;
    question_count: number;
  }[];
  summary: {
    total_surveys: number;
    total_questions: number;
    total_panelists: number;
    total_responses: number;
    estimated_columns: number;
    estimated_rows: number;
  };
  available_formats: string[];
}

@Injectable({
  providedIn: 'root'
})
export class SurveysService {
  private readonly apiUrl = `${environment.apiUrl}/surveys`;

  constructor(private http: HttpClient) {}

  // ================================================================
  // ADMIN ENDPOINTS - Gestion complète des sondages
  // ================================================================

  /**
   * Récupérer tous les sondages avec pagination et filtres (ADMIN)
   */
  getAllSurveys(params?: SurveyQueryParams): Observable<SurveysResponse> {
    let httpParams = new HttpParams();

    if (params) {
      if (params.page !== undefined) httpParams = httpParams.set('page', params.page.toString());
      if (params.limit !== undefined) httpParams = httpParams.set('limit', params.limit.toString());
      if (params.search) httpParams = httpParams.set('search', params.search);
      if (params.status) httpParams = httpParams.set('status', params.status);

      // ✅ CORRECTION: utiliser category_id
      if (params.category_id) httpParams = httpParams.set('category_id', params.category_id.toString());

      if (params.creator_id) httpParams = httpParams.set('creator_id', params.creator_id.toString());
      if (params.sort) httpParams = httpParams.set('sort', params.sort);
      if (params.order) httpParams = httpParams.set('order', params.order);
      if (params.date_from) httpParams = httpParams.set('date_from', params.date_from);
      if (params.date_to) httpParams = httpParams.set('date_to', params.date_to);
      if (params.has_responses !== undefined) httpParams = httpParams.set('has_responses', params.has_responses.toString());

      // ❌ SUPPRIMER priority_min
    }

    return this.http.get<SurveysResponse>(this.apiUrl, { params: httpParams });
  }

  // ================================================================
  // SONDAGES ENRICHIS - Nouvelles méthodes
  // ================================================================

  /**
   * 📊 Récupérer tous les sondages ENRICHIS avec métriques calculées (ADMIN)
   */
  getEnrichedSurveys(params?: SurveyQueryParams): Observable<EnrichedSurveysResponse> {
    console.log('🌐 GET /api/surveys/enriched', params);

    let httpParams = new HttpParams();

    if (params) {
      if (params.page !== undefined) httpParams = httpParams.set('page', params.page.toString());
      if (params.limit !== undefined) httpParams = httpParams.set('limit', params.limit.toString());
      if (params.search) httpParams = httpParams.set('search', params.search);
      if (params.status) httpParams = httpParams.set('status', params.status);
      if (params.category_id) httpParams = httpParams.set('category_id', params.category_id.toString());
      if (params.creator_id) httpParams = httpParams.set('creator_id', params.creator_id.toString());
      if (params.sort) httpParams = httpParams.set('sort', params.sort);
      if (params.order) httpParams = httpParams.set('order', params.order);
      if (params.date_from) httpParams = httpParams.set('date_from', params.date_from);
      if (params.date_to) httpParams = httpParams.set('date_to', params.date_to);
      if (params.has_responses !== undefined) httpParams = httpParams.set('has_responses', params.has_responses.toString());
    }

    return this.http.get<EnrichedSurveysResponse>(`${this.apiUrl}/enriched`, { params: httpParams });
  }

  /**
   * 📊 Récupérer un sondage enrichi par ID (ADMIN)
   */
  getEnrichedSurvey(id: number): Observable<{ success: boolean; data: SurveyEnriched }> {
    console.log(`🌐 GET /api/surveys/${id}/enriched`);
    return this.http.get<{ success: boolean; data: SurveyEnriched }>(
      `${this.apiUrl}/${id}/enriched`
    );
  }

  /**
   * 📊 Récupérer les statistiques enrichies du dashboard (ADMIN)
   */
  getEnrichedDashboardStats(): Observable<any> {
    console.log('🌐 GET /api/surveys/dashboard/enriched-stats');
    return this.http.get<any>(`${this.apiUrl}/dashboard/enriched-stats`);
  }

  /**
   * 🔍 Analyser des critères de ciblage (ADMIN)
   */
  analyzeTargeting(targetCriteria: any): Observable<any> {
    console.log('🌐 POST /api/surveys/analyze-targeting', targetCriteria);
    return this.http.post<any>(
      `${this.apiUrl}/analyze-targeting`,
      { target_criteria: targetCriteria }
    );
  }

  /**
   * Statistiques des sondages (ADMIN)
   */
  getSurveyStats(): Observable<SurveyStats> {
    return this.http.get<any>(`${this.apiUrl}/statistics`).pipe(
      map((response) => this.transformSurveyStatsResponse(response))
    );
  }

  /**
   * Récupérer un sondage par ID (ADMIN)
   */
  getSurveyById(id: number): Observable<Survey> {
    return this.http.get<Survey>(`${this.apiUrl}/${id}`);
  }

  /**
   * Créer un nouveau sondage (ADMIN)
   */
  createSurvey(data: CreateSurveyDto): Observable<Survey> {
    return this.http.post<Survey>(this.apiUrl, data);
  }

  /**
   * Mettre à jour un sondage (ADMIN)
   */
  updateSurvey(id: number, data: UpdateSurveyDto): Observable<Survey> {
    return this.http.patch<Survey>(`${this.apiUrl}/${id}`, data);
  }

  /**
   * Supprimer un sondage (ADMIN)
   */
  deleteSurvey(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  /**
   * Publier un sondage (ADMIN)
   */
  publishSurvey(id: number): Observable<Survey> {
    return this.http.post<Survey>(`${this.apiUrl}/${id}/publish`, {});
  }

  /**
   * Suspendre un sondage (ADMIN)
   */
  pauseSurvey(id: number): Observable<Survey> {
    return this.http.post<Survey>(`${this.apiUrl}/${id}/pause`, {});
  }

  /**
   * Réactiver un sondage en pause (ADMIN)
   */
  resumeSurvey(id: number): Observable<Survey> {
    return this.http.post<Survey>(`${this.apiUrl}/${id}/resume`, {});
  }

  /**
   * Désactiver définitivement un sondage (ADMIN)
   */
  deactivateSurvey(id: number): Observable<Survey> {
    return this.http.post<Survey>(`${this.apiUrl}/${id}/deactivate`, {});
  }

  /**
   * Basculer entre active et paused (ADMIN)
   */
  toggleSurveyStatus(id: number): Observable<Survey & { previous_status: string }> {
    return this.http.patch<Survey & { previous_status: string }>(
      `${this.apiUrl}/${id}/toggle-status`,
      {}
    );
  }

  /**
   * Valider un sondage avant publication (ADMIN)
   */
  validateSurvey(data: SurveyValidationDto): Observable<ValidationResult> {
    return this.http.post<ValidationResult>(`${this.apiUrl}/validate`, data);
  }

  // ================================================================
  // ANALYTICS ET RAPPORTS (ADMIN)
  // ================================================================

  /**
   * Analytics détaillées d'un sondage (ADMIN)
   */
  getSurveyAnalytics(id: number, filters?: AnalyticsFilterDto): Observable<SurveyAnalytics> {
    let httpParams = new HttpParams();

    if (filters) {
      if (filters.date_from) httpParams = httpParams.set('date_from', filters.date_from);
      if (filters.date_to) httpParams = httpParams.set('date_to', filters.date_to);
      if (filters.include_demographics !== undefined) httpParams = httpParams.set('include_demographics', filters.include_demographics.toString());
      if (filters.include_quality_metrics !== undefined) httpParams = httpParams.set('include_quality_metrics', filters.include_quality_metrics.toString());
      if (filters.include_temporal_data !== undefined) httpParams = httpParams.set('include_temporal_data', filters.include_temporal_data.toString());
      if (filters.include_device_data !== undefined) httpParams = httpParams.set('include_device_data', filters.include_device_data.toString());
    }

    return this.http.get<SurveyAnalytics>(`${this.apiUrl}/${id}/analytics`, { params: httpParams });
  }

  /**
   * Exporter les données d'un sondage (ADMIN)
   */
  exportSurveyData(id: number, filters?: ExportFilterDto): Observable<Blob> {
    let httpParams = new HttpParams();

    if (filters) {
      if (filters.format) httpParams = httpParams.set('format', filters.format);
      if (filters.include_user_info !== undefined) httpParams = httpParams.set('include_user_info', filters.include_user_info.toString());
      if (filters.include_analytics !== undefined) httpParams = httpParams.set('include_analytics', filters.include_analytics.toString());
      if (filters.date_from) httpParams = httpParams.set('date_from', filters.date_from);
      if (filters.date_to) httpParams = httpParams.set('date_to', filters.date_to);
      if (filters.quality_threshold !== undefined) httpParams = httpParams.set('quality_threshold', filters.quality_threshold.toString());
      if (filters.status_filter) httpParams = httpParams.set('status_filter', filters.status_filter);
    }

    return this.http.get(`${this.apiUrl}/${id}/export`, {
      params: httpParams,
      responseType: 'blob'
    });
  }

  // ================================================================
  // CIBLAGE ET ÉLIGIBILITÉ
  // ================================================================

  /**
   * Estimer l'audience potentielle (ADMIN)
   */
  estimateAudience(criteria: TargetingCriteriaDto): Observable<{ estimated_participants: number; criteria_applied: any }> {
    return this.http.post<any>(`${this.apiUrl}/estimate-audience`, criteria);
  }

  /**
   * Vérifier l'éligibilité d'un utilisateur (TOUS)
   */
  checkEligibility(id: number): Observable<EligibilityCheck> {
    return this.http.get<EligibilityCheck>(`${this.apiUrl}/${id}/eligibility`);
  }

  // ================================================================
  // GESTION DES RÉPONSES (PANÉLISTES)
  // ================================================================

  /**
   * Sondages éligibles pour l'utilisateur connecté (PANÉLISTES)
   */
  getEligibleSurveys(): Observable<Survey[]> {
    return this.http.get<Survey[]>(`${this.apiUrl}/eligible`);
  }

  /**
   * Démarrer une réponse à un sondage (PANÉLISTES)
   */
  startSurveyResponse(id: number, response: CreateSurveyResponseDto): Observable<UserSurvey> {
    return this.http.post<UserSurvey>(`${this.apiUrl}/${id}/responses`, response);
  }

  /**
   * Compléter une réponse (PANÉLISTES)
   */
  completeSurveyResponse(id: number, response: CreateSurveyResponseDto): Observable<UserSurvey> {
    return this.http.put<UserSurvey>(`${this.apiUrl}/${id}/responses/complete`, response);
  }

  /**
   * Récupérer ma réponse à un sondage (PANÉLISTES)
   */
  getMyResponse(id: number): Observable<UserSurvey> {
    return this.http.get<UserSurvey>(`${this.apiUrl}/${id}/responses/me`);
  }

  /**
   * Mes statistiques de participation (PANÉLISTES)
   */
  getMyStats(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/user/stats`);
  }

  // ================================================================
  // INTERACTIONS SOCIALES (TOUS)
  // ================================================================

  /**
   * Liker/unliker un sondage
   */
  toggleLike(id: number): Observable<{ liked: boolean; totalLikes: number }> {
    return this.http.post<any>(`${this.apiUrl}/${id}/like`, {});
  }

  /**
   * Ajouter un commentaire
   */
  addComment(id: number, comment: CommentDto): Observable<SurveyComment> {
    return this.http.post<SurveyComment>(`${this.apiUrl}/${id}/comments`, comment);
  }

  /**
   * Récupérer les commentaires
   */
  getComments(id: number, page: number = 1, limit: number = 10): Observable<{ comments: SurveyComment[]; pagination: any }> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());
    return this.http.get<any>(`${this.apiUrl}/${id}/comments`, { params });
  }

  /**
   * Partager un sondage
   */
  shareSurvey(id: number, shareData: ShareDto): Observable<{ shareUrl: string; shareCount: number }> {
    return this.http.post<any>(`${this.apiUrl}/${id}/share`, shareData);
  }

  // ================================================================
  // OPÉRATIONS BULK (ADMIN)
  // ================================================================

  /**
   * Actions en masse sur les sondages (ADMIN)
   */
  bulkAction(action: BulkSurveyActionDto): Observable<any> {
    return this.http.post(`${this.apiUrl}/bulk/action`, action);
  }

  /**
   * Rechercher des sondages
   */
  searchSurveys(searchTerm: string, limit: number = 10): Observable<Survey[]> {
    const params = new HttpParams()
      .set('q', searchTerm)
      .set('limit', limit.toString());
    return this.http.get<Survey[]>(`${this.apiUrl}/search`, { params });
  }





  // ================================================================
  // GESTION DES IMAGES (ADMIN)
  // ================================================================

  /**
   * 📸 Upload image de couverture du survey (ADMIN)
   */
  uploadCoverImage(surveyId: number, file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<any>(
      `${this.apiUrl}/${surveyId}/cover-image`,
      formData
    );
  }

  /**
   * 🗑️ Supprimer image de couverture du survey (ADMIN)
   */
  deleteCoverImage(surveyId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${this.apiUrl}/${surveyId}/cover-image`
    );
  }

  /**
   * 📸 Upload image pour une question (ADMIN)
   * ⚠️ Endpoint prêt mais pas encore utilisé par le frontend
   */
  uploadQuestionImage(
    surveyId: number,
    file: File,
    questionName: string,
    type: 'question' | 'choice',
    choiceName?: string
  ): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('questionName', questionName);
    formData.append('type', type);
    if (choiceName) {
      formData.append('choiceName', choiceName);
    }

    return this.http.post<any>(
      `${this.apiUrl}/${surveyId}/question-image`,
      formData
    );
  }

  /**
   * 🗑️ Supprimer image d'une question (ADMIN)
   * ⚠️ Endpoint prêt mais pas encore utilisé par le frontend
   */
  deleteQuestionImage(surveyId: number, publicId: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${this.apiUrl}/${surveyId}/question-image`,
      {
        body: { publicId }
      }
    );
  }







  // ================================================================
  // HELPER METHODS
  // ================================================================

  /**
   * ✅ Transformer la réponse des stats du backend
   * Inclut TOUTES les propriétés requises par SurveyStats
   */
  private transformSurveyStatsResponse(response: any): SurveyStats {
    const byStatus: any = {
      draft: 0,
      active: 0,
      paused: 0,
      completed: 0,
      archived: 0
    };

    if (response.by_status) {
      Object.keys(response.by_status).forEach(status => {
        if (byStatus.hasOwnProperty(status)) {
          byStatus[status] = response.by_status[status];
        }
      });
    }

    return {
      // Compteurs de sondages
      total_surveys: response.total_surveys || 0,
      active_surveys: response.active_surveys || 0,
      draft_surveys: response.draft_surveys || 0,
      completed_surveys: response.completed_surveys || 0,
      paused_surveys: response.paused_surveys || 0,  // ✅ AJOUTÉ

      // ✅ AJOUT : Compteurs de réponses détaillés
      total_responses: response.total_responses || 0,
      completed_responses: response.completed_responses || 0,
      in_progress_responses: response.in_progress_responses || 0,
      abandoned_responses: response.abandoned_responses || 0,

      // Taux de complétion moyen
      avg_completion_rate: response.avg_completion_rate || 0,

      // Répartition par statut
      by_status: byStatus,

      // ✅ AJOUT : Points distribués réels
      total_points_distributed: response.total_points_distributed || 0,

      // Répartition par catégorie
      by_category: response.by_category || [],

      // Activité récente
      recent_activity: response.recent_activity || {
        surveys_created_today: 0,
        surveys_created_week: 0,
        surveys_created_month: 0,
        responses_today: 0,
        responses_week: 0
      }
    };
  }

  /**
   * Formater le statut avec couleur et icône
   */
  getStatusBadge(status: string): { label: string; color: string; icon: string; class: string } {
    const badges = {
      draft: {
        label: 'Brouillon',
        color: '#6b7280',
        icon: 'edit',
        class: 'status-draft'
      },
      active: {
        label: 'Actif',
        color: '#10b981',
        icon: 'play_circle',
        class: 'status-active'
      },
      paused: {
        label: 'Suspendu',
        color: '#f59e0b',
        icon: 'pause_circle',
        class: 'status-paused'
      },
      completed: {
        label: 'Terminé',
        color: '#3b82f6',
        icon: 'check_circle',
        class: 'status-completed'
      },
      archived: {
        label: 'Archivé',
        color: '#9ca3af',
        icon: 'archive',
        class: 'status-archived'
      }
    };
    return badges[status as keyof typeof badges] || badges.draft;
  }

  /**
   * Formater la durée estimée
   */
  formatDuration(minutes: number | undefined): string {
    if (!minutes) return 'Non spécifié';
    if (minutes < 60) return `${minutes}min`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h${remainingMinutes}min` : `${hours}h`;
  }

  /**
   * Formater le taux de completion
   */
  formatCompletionRate(rate: number): string {
    return `${(rate * 100).toFixed(1)}%`;
  }

  /**
   * Calculer le score de popularité
   */
  calculatePopularityScore(survey: Survey): number {
    const views = survey.view_count || 0;
    const responses = survey.current_participants || 0;
    const likes = survey._count?.likes || 0;
    const comments = survey._count?.comments || 0;

    return views * 0.1 + responses * 2 + likes * 1.5 + comments * 3;
  }

  /**
   * Obtenir la couleur de priorité
   */
  getPriorityColor(priority: number): string {
    if (priority >= 80) return '#ef4444'; // Rouge - Critique
    if (priority >= 60) return '#f59e0b'; // Orange - Élevée
    if (priority >= 40) return '#3b82f6'; // Bleu - Normale
    if (priority >= 20) return '#10b981'; // Vert - Faible
    return '#6b7280'; // Gris - Très faible
  }

  /**
   * Formater la date de publication
   */
  formatPublishDate(publishedAt?: string): string {
    if (!publishedAt) return 'Non publié';
    try {
      return new Date(publishedAt).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'Date invalide';
    }
  }


  getById(id: number): Observable<Survey> {
    return this.http.get<Survey>(`${this.apiUrl}/surveys/${id}`);
  }

  create(surveyData: CreateSurveyDto): Observable<Survey> {
    return this.http.post<Survey>(`${this.apiUrl}/surveys`, surveyData);
  }

  update(id: number, surveyData: UpdateSurveyDto): Observable<Survey> {
    return this.http.patch<Survey>(`${this.apiUrl}/surveys/${id}`, surveyData);
  }


// Méthode corrigée pour accepter TOUS les paramètres
  getSurveyResponses(
    surveyId: number,
    page: number = 1,
    limit: number = 10,
    status?: string,
    search?: string, // ← Nouveau paramètre
    includeUser: boolean = true
  ) {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString())
      .set('include_user', includeUser.toString());

    if (status && status !== 'all') {
      params = params.set('status', status);
    }

    if (search) {
      params = params.set('search', search);
    }

    return this.http.get<any>(`${this.apiUrl}/${surveyId}/responses`, { params });
  }


  /**
   * Valider ou invalider une réponse (ADMIN)
   */
  validateSurveyResponse(
    surveyId: number,
    responseId: number,
    isValid: boolean
  ): Observable<any> {
    return this.http.patch<any>(
      `${this.apiUrl}/${surveyId}/responses/${responseId}/validate`,
      { is_valid: isValid }
    );
  }

  /**
   * Récupérer toutes les réponses globalement (ADMIN)
   * Endpoint global pour la vue des réponses
   */
  getAllResponses(params?: {
    page?: number;
    limit?: number;
    sort?: string;
    order?: 'asc' | 'desc';
    survey_ids?: number[];
    status?: string;
    quality_min?: number;
    validation?: 'valid' | 'invalid' | 'pending';
    device_type?: string;
    date_from?: string;
    date_to?: string;
    search?: string;
    include_user?: boolean;
    include_survey?: boolean;
  }): Observable<any> {
    let httpParams = new HttpParams();

    if (params) {
      if (params.page) httpParams = httpParams.set('page', params.page.toString());
      if (params.limit) httpParams = httpParams.set('limit', params.limit.toString());
      if (params.sort) httpParams = httpParams.set('sort', params.sort);
      if (params.order) httpParams = httpParams.set('order', params.order);
      if (params.survey_ids?.length) {
        httpParams = httpParams.set('survey_ids', params.survey_ids.join(','));
      }
      if (params.status) httpParams = httpParams.set('status', params.status);
      if (params.quality_min !== undefined) {
        httpParams = httpParams.set('quality_min', params.quality_min.toString());
      }
      if (params.validation) httpParams = httpParams.set('validation', params.validation);
      if (params.device_type) httpParams = httpParams.set('device_type', params.device_type);
      if (params.date_from) httpParams = httpParams.set('date_from', params.date_from);
      if (params.date_to) httpParams = httpParams.set('date_to', params.date_to);
      if (params.search) httpParams = httpParams.set('search', params.search);
      if (params.include_user !== undefined) {
        httpParams = httpParams.set('include_user', params.include_user.toString());
      }
      if (params.include_survey !== undefined) {
        httpParams = httpParams.set('include_survey', params.include_survey.toString());
      }
    }

    return this.http.get<any>(`${this.apiUrl}/responses/all`, { params: httpParams });
  }





  // ================================================================
  // HELPER METHODS POUR DONNÉES ENRICHIES
  // ================================================================

  getPerformanceStatusClass(status: SurveyEnriched['performance_status']): string {
    const classMap = {
      'excellent': 'status-excellent',
      'good': 'status-good',
      'needs-attention': 'status-warning',
      'critical': 'status-critical'
    };
    return classMap[status] || 'status-default';
  }

  getPerformanceStatusIcon(status: SurveyEnriched['performance_status']): string {
    const iconMap = {
      'excellent': 'star',
      'good': 'thumb_up',
      'needs-attention': 'warning',
      'critical': 'error'
    };
    return iconMap[status] || 'help';
  }

  getPerformanceStatusLabel(status: SurveyEnriched['performance_status']): string {
    const labelMap = {
      'excellent': 'Excellent',
      'good': 'Bon',
      'needs-attention': 'Attention requise',
      'critical': 'Critique'
    };
    return labelMap[status] || 'Inconnu';
  }

  formatCostFCFA(amount: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XOF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  }

  formatPercentage(value: number, decimals: number = 1): string {
    return `${value.toFixed(decimals)}%`;
  }

  formatDaysToTarget(days: number | null): string {
    if (days === null) return 'N/A';
    if (days === 0) return 'Objectif atteint';
    if (days === 1) return '1 jour';
    if (days < 7) return `${days} jours`;
    if (days < 30) {
      const weeks = Math.ceil(days / 7);
      return `${weeks} semaine${weeks > 1 ? 's' : ''}`;
    }
    const months = Math.ceil(days / 30);
    return `${months} mois`;
  }

  getBudgetStatus(budgetUsageRate: number): 'low' | 'medium' | 'high' | 'critical' {
    if (budgetUsageRate < 50) return 'low';
    if (budgetUsageRate < 70) return 'medium';
    if (budgetUsageRate < 90) return 'high';
    return 'critical';
  }

  getProgressBarColor(rate: number): 'primary' | 'accent' | 'warn' {
    if (rate < 20) return 'warn';
    if (rate < 50) return 'accent';
    return 'primary';
  }

  getBudgetStatusClass(status: 'low' | 'medium' | 'high' | 'critical'): string {
    const classMap = {
      'low': 'budget-low',
      'medium': 'budget-medium',
      'high': 'budget-high',
      'critical': 'budget-critical'
    };
    return classMap[status] || 'budget-default';
  }





  /**
   * 📊 Exporter les réponses d'un sondage en Excel (format professionnel)
   * - Uniquement les réponses COMPLÈTES
   * - Labels des questions (pas les IDs techniques)
   * - 3 feuilles: Réponses, Résumé, Analyse par question
   */
  exportSurveyResponses(
    surveyId: number,
    options: { format?: 'xlsx' | 'csv' | 'json' } = { format: 'xlsx' }
  ): Observable<Blob> {
    const params = new HttpParams().set('format', options.format || 'xlsx');

    return this.http.get(`${this.apiUrl}/${surveyId}/export-responses`, {
      params,
      responseType: 'blob'
    });
  }





  /**
   * 📊 Export matriciel Panélistes x Sondages (GET)
   * Génère un fichier Excel/CSV/JSON où :
   * - Chaque LIGNE = un panéliste
   * - Les COLONNES sont GROUPÉES par sondage
   * - Sous chaque sondage, les colonnes sont les questions
   */
  exportPanelistMatrix(options: PanelistMatrixExportOptions = {}): Observable<Blob> {
    let params = new HttpParams();

    if (options.survey_ids?.length) {
      params = params.set('survey_ids', options.survey_ids.join(','));
    }
    if (options.format) {
      params = params.set('format', options.format);
    }
    if (options.completed_only !== undefined) {
      params = params.set('completed_only', options.completed_only.toString());
    }
    if (options.include_demographics !== undefined) {
      params = params.set('include_demographics', options.include_demographics.toString());
    }

    return this.http.get(`${this.apiUrl}/export/panelist-matrix`, {
      params,
      responseType: 'blob'
    });
  }

  /**
   * 📊 Export matriciel Panélistes x Sondages (POST)
   * Version POST pour les requêtes complexes
   */
  exportPanelistMatrixPost(options: PanelistMatrixExportOptions): Observable<Blob> {
    return this.http.post(`${this.apiUrl}/export/panelist-matrix`, options, {
      responseType: 'blob'
    });
  }

  /**
   * 📊 Prévisualisation des données disponibles pour l'export matriciel
   * Retourne les statistiques avant de lancer l'export
   */
  getPanelistMatrixExportInfo(surveyIds?: number[]): Observable<{
    success: boolean;
    message: string;
    data: PanelistMatrixExportInfo;
  }> {
    let params = new HttpParams();

    if (surveyIds?.length) {
      params = params.set('survey_ids', surveyIds.join(','));
    }

    return this.http.get<{
      success: boolean;
      message: string;
      data: PanelistMatrixExportInfo;
    }>(`${this.apiUrl}/export/panelist-matrix/info`, { params });
  }

  /**
   * 📥 Télécharger l'export matriciel avec gestion du nom de fichier
   * Helper pour déclencher le téléchargement côté client
   */
  downloadPanelistMatrix(options: PanelistMatrixExportOptions = {}): void {
    this.exportPanelistMatrix(options).subscribe({
      next: (blob) => {
        // Déterminer l'extension selon le format
        const format = options.format || 'xlsx';
        const extension = format === 'xlsx' ? 'xlsx' : format === 'csv' ? 'csv' : 'json';
        const mimeType = format === 'xlsx'
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : format === 'csv'
            ? 'text/csv'
            : 'application/json';

        // Générer le nom de fichier
        const timestamp = new Date().toISOString().split('T')[0];
        const filename = `export-panelistes-matrix-${timestamp}.${extension}`;

        // Créer le lien de téléchargement
        const url = window.URL.createObjectURL(new Blob([blob], { type: mimeType }));
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: (error) => {
        console.error('❌ Erreur lors du téléchargement:', error);
      }
    });
  }




}
