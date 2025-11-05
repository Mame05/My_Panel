// ===== projects/panel-app/src/app/features/surveys/panel-surveys.service.ts =====

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/admin';

export type PanelListStatus = 'all' | 'available' | 'in_progress' | 'completed';
export type PanelListSort = 'published_at' | 'popular' | 'reward' | 'duration';

// ✅ AJOUT: Interface pour la catégorie (basée sur votre schéma Prisma)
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

// ✅ MODIFICATION: category passe de string? à SurveyCategory?
export interface PanelSurveyListItem {
  id: number;
  title: string;
  description?: string;
  points_reward: number;
  xp_reward: number;
  estimated_duration?: number;

  // ✅ AVANT: category?: string;
  // ✅ APRÈS: category?: SurveyCategory;
  category?: SurveyCategory;

  // ✅ NOUVEAU : Images de couverture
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
  my_status: 'none' | 'in_progress' | 'completed';
  _count?: {
    user_surveys: number;
    likes?: number;
    comments?: number;
    shares?: number;
  };
}

export interface PanelSurveyListResponse {
  data: PanelSurveyListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalActive: number;
    totalPages: number;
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
