// ================================================================
// SERVICE - PANEL ANALYSIS
// projects/panel-app/src/app/features/analysis/services/panel-analysis.service.ts
// ✅ VERSION CORRIGÉE AVEC FAVORIS OPTIMISÉS
// ================================================================

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/admin';

// ============================================
// Interfaces
// ============================================

export interface AnalysisCardData {
  id: number;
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
  createdAt: Date | string;
  updatedAt: Date | string;
  publishedAt?: Date | string | null;
  survey?: {
    id: number;
    title: string;
    coverImageUrl?: string | null;
    coverImagePublicId?: string | null;
    coverImageMetadata?: {
      width: number;
      height: number;
      format: string;
      size: number;
      uploadedAt: string;
    } | null;
    category?: {
      id: number;
      name: string;
      icon?: string;
      color?: string;
    };
  };
  // Informations enrichies si utilisateur connecté
  userHasLiked?: boolean;
  userHasCommented?: boolean;
}

export interface AnalysisFilters {
  search?: string;
  surveyId?: number;
  categoryId?: number;
  sortBy?: 'recent' | 'popular' | 'trending' | 'views';
  page?: number;
  limit?: number;
}

export interface AnalysisListResponse {
  data: AnalysisCardData[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface AnalysisStats {
  totalAnalyses: number;
  totalViews: number;
  totalLikes: number;
  totalComments: number;
}

export interface UserInteractionsResponse {
  liked: AnalysisCardData[];
  commented: AnalysisCardData[];
  total: {
    liked: number;
    commented: number;
  };
}

@Injectable({
  providedIn: 'root'
})
export class PanelAnalysisService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/panelist/survey-analyses`;

  // ============================================
  // Récupération des analyses
  // ============================================

  /**
   * Feed principal des analyses publiées
   */
  getAll(filters: AnalysisFilters = {}): Observable<AnalysisListResponse> {
    let params = new HttpParams();

    if (filters.search) params = params.set('search', filters.search);
    if (filters.surveyId) params = params.set('surveyId', filters.surveyId.toString());
    if (filters.categoryId) params = params.set('categoryId', filters.categoryId.toString());
    if (filters.sortBy) params = params.set('sortBy', filters.sortBy);
    if (filters.page) params = params.set('page', filters.page.toString());
    if (filters.limit) params = params.set('limit', filters.limit.toString());

    return this.http.get<AnalysisListResponse>(this.baseUrl, { params });
  }

  /**
   * Analyses tendances (dernières 24h)
   */
  getTrending(limit: number = 10): Observable<AnalysisListResponse> {
    const params = new HttpParams().set('limit', limit.toString());
    return this.http.get<AnalysisListResponse>(`${this.baseUrl}/trending`, { params });
  }

  /**
   * Analyses populaires (all time)
   */
  getPopular(limit: number = 10): Observable<AnalysisListResponse> {
    const params = new HttpParams().set('limit', limit.toString());
    return this.http.get<AnalysisListResponse>(`${this.baseUrl}/popular`, { params });
  }

  /**
   * Analyses récentes
   */
  getRecent(limit: number = 10): Observable<AnalysisListResponse> {
    const params = new HttpParams().set('limit', limit.toString());
    return this.http.get<AnalysisListResponse>(`${this.baseUrl}/recent`, { params });
  }

  /**
   * Analyses les plus vues
   */
  getMostViewed(limit: number = 10): Observable<AnalysisListResponse> {
    const params = new HttpParams().set('limit', limit.toString());
    return this.http.get<AnalysisListResponse>(`${this.baseUrl}/most-viewed`, { params });
  }

  /**
   * Détail d'une analyse (incrémente les vues automatiquement)
   */
  getOne(id: number): Observable<AnalysisCardData> {
    return this.http.get<AnalysisCardData>(`${this.baseUrl}/${id}`);
  }

  // ============================================
  // Filtres spécifiques
  // ============================================

  /**
   * Analyses d'un sondage spécifique
   */
  getBySurvey(surveyId: number, filters: AnalysisFilters = {}): Observable<AnalysisListResponse> {
    let params = new HttpParams();

    if (filters.search) params = params.set('search', filters.search);
    if (filters.sortBy) params = params.set('sortBy', filters.sortBy);
    if (filters.page) params = params.set('page', filters.page.toString());
    if (filters.limit) params = params.set('limit', filters.limit.toString());

    return this.http.get<AnalysisListResponse>(`${this.baseUrl}/survey/${surveyId}`, { params });
  }

  /**
   * Analyses d'une catégorie spécifique
   */
  getByCategory(categoryId: number, filters: AnalysisFilters = {}): Observable<AnalysisListResponse> {
    let params = new HttpParams();

    if (filters.search) params = params.set('search', filters.search);
    if (filters.sortBy) params = params.set('sortBy', filters.sortBy);
    if (filters.page) params = params.set('page', filters.page.toString());
    if (filters.limit) params = params.set('limit', filters.limit.toString());

    return this.http.get<AnalysisListResponse>(`${this.baseUrl}/category/${categoryId}`, { params });
  }

  // ============================================
  // ✅ INTERACTIONS UTILISATEUR - CORRIGÉES
  // ============================================

  /**
   * Mes interactions (analyses likées ou commentées)
   */
  getMyInteractions(): Observable<UserInteractionsResponse> {
    return this.http.get<UserInteractionsResponse>(`${this.baseUrl}/user/my-interactions`);
  }

  /**
   * ✅ CORRIGÉ : Mes favoris avec pagination
   */
  getMyFavorites(page: number = 1, limit: number = 20): Observable<AnalysisListResponse> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    return this.http.get<AnalysisListResponse>(`${this.baseUrl}/user/my-favorites`, { params });
  }

  /**
   * ✅ NOUVEAU : Nombre de favoris
   */
  getFavoritesCount(): Observable<{ count: number }> {
    return this.http.get<{ count: number }>(`${this.baseUrl}/user/favorites-count`);
  }

  /**
   * Suggestions personnalisées
   */
  getSuggestions(limit: number = 10): Observable<AnalysisListResponse> {
    const params = new HttpParams().set('limit', limit.toString());
    return this.http.get<AnalysisListResponse>(`${this.baseUrl}/user/suggestions`, { params });
  }

  // ============================================
  // Statistiques
  // ============================================

  /**
   * Vue d'ensemble des statistiques publiques
   */
  getStats(): Observable<AnalysisStats> {
    return this.http.get<AnalysisStats>(`${this.baseUrl}/stats/overview`);
  }

  // ============================================
  // Recherche avancée
  // ============================================

  /**
   * Recherche avec tous les filtres combinés
   */
  advancedSearch(filters: AnalysisFilters): Observable<AnalysisListResponse> {
    return this.getAll(filters);
  }
}
