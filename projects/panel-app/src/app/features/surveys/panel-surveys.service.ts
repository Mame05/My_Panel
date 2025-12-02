// ================================================================
// projects/panel-app/src/app/features/surveys/panel-surveys.service.ts
// ✅ VERSION CORRIGÉE AVEC INTERFACE COUNTS
// ================================================================

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/admin';

export type PanelListStatus = 'all' | 'available' | 'in_progress' | 'completed';
export type PanelListSort = 'published_at' | 'popular' | 'reward' | 'duration';

// Interface pour la catégorie
export interface SurveyCategory {
  id: number;
  key: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  is_active: boolean;
  sort_order: number;
}

// Interface pour un sondage dans la liste
export interface PanelSurveyListItem {
  id: number;
  title: string;
  description?: string;
  points_reward: number;
  xp_reward: number;
  estimated_duration?: number;
  category?: SurveyCategory;

  // Images de couverture
  cover_image_url?: string | null;
  cover_image_public_id?: string | null;
  cover_image_metadata?: {
    width: number;
    height: number;
    format: string;
    size: number;
    uploadedAt: string;
  } | null;

  tags?: string[];
  view_count?: number;
  status: string;
  published_at?: string;
  expires_at?: string;

  // ✅ CORRIGÉ : Peut être null/undefined
  my_status?: 'none' | 'in_progress' | 'completed' | null;
  my_progress?: number;
  my_quality_score?: number | null;
  is_new?: boolean;
  slots_remaining?: number | null;

  _count?: {
    user_surveys: number;
    likes?: number;
    comments?: number;
    shares?: number;
  };
}

// ✅ NOUVEAU : Interface pour les compteurs par statut
export interface SurveyStatusCounts {
  all: number;
  available: number;
  in_progress: number;
  completed: number;
}

// Interface pour la réponse de la liste
export interface PanelSurveyListResponse {
  data: PanelSurveyListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore?: boolean;
    totalActive?: number;
  };
  // ✅ NOUVEAU : Compteurs globaux du backend
  counts?: SurveyStatusCounts;
  meta?: {
    userStats: {
      available: number;
      in_progress: number;
      completed: number;
      total_points_available: number;
    };
    filters_applied: {
      search: boolean;
      status: string;
      sort: string;
      order: string;
    };
  };
}

@Injectable({ providedIn: 'root' })
export class PanelSurveysService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/panelist/surveys`;

  /**
   * Liste des sondages pour le panéliste
   */
  list(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: PanelListStatus;
    sort?: PanelListSort;
    order?: 'asc' | 'desc';
  }): Observable<PanelSurveyListResponse> {
    let p = new HttpParams();
    if (params.page) p = p.set('page', params.page);
    if (params.limit) p = p.set('limit', params.limit);
    if (params.search) p = p.set('search', params.search);
    if (params.status) p = p.set('status', params.status);
    if (params.sort) p = p.set('sort', params.sort);
    if (params.order) p = p.set('order', params.order);
    return this.http.get<PanelSurveyListResponse>(this.base, { params: p });
  }

  /**
   * Détail d'un sondage
   */
  getDetail(id: number): Observable<any> {
    return this.http.get(`${this.base}/${id}`);
  }

  /**
   * Démarrer une participation
   */
  startSurvey(id: number, payload: any): Observable<any> {
    return this.http.post(`${this.base}/${id}/responses/start`, payload);
  }

  /**
   * Sauvegarder / compléter la participation
   */
  completeSurvey(id: number, payload: any): Observable<any> {
    return this.http.put(`${this.base}/${id}/responses/complete`, payload);
  }

  /**
   * Récupérer ma réponse en cours
   */
  getMyResponse(id: number): Observable<any> {
    return this.http.get(`${this.base}/${id}/responses/me`);
  }

  /**
   * Statistiques personnelles du panéliste
   */
  getMyStats(): Observable<any> {
    return this.http.get(`${this.base}/stats`);
  }
}
