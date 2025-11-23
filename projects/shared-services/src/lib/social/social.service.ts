// ================================================================
// SOCIAL SERVICE COMPLET - 100% DONNÉES BACKEND
// ================================================================
// Fichier: projects/shared-services/src/lib/social/social.service.ts

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { tap, map, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import {environment} from '@env/admin';


// ================================================================
// INTERFACES BASÉES SUR VOTRE SCHÉMA PRISMA
// ================================================================
export interface Author {
  id: number;
  name: string;
  firstName: string;
  lastName: string;
  level: number;
  xp: number;
  avatar?: string;
}

export interface Comment {
  id: number;
  content: string;
  user_id: number;
  target_type: string;
  target_id: number;
  parent_id?: number;
  depth: number;
  like_count: number;
  reply_count: number;
  is_approved: boolean;
  is_flagged: boolean;
  created_at: string;
  updated_at: string;
  is_pinned: boolean;
  author: Author;
  isLikedByUser?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  replies?: Comment[];
}

export interface Like {
  id: number;
  user_id: number;
  target_type: string;
  target_id: number;
  created_at: string;
}

export interface Survey {
  id: number;
  title: string;
  description?: string;
  status: string;
  view_count: number;
  completion_rate: number;
  created_by: number;
  created_at: string;
  comment_count?: number;
  like_count?: number;
  engagement_score?: number;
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
  popularity_score: number;
  trending_score: number;
  created_at: string;
  published_at?: string;
}

export interface UserSurvey {
  id: number;
  user_id: number;
  survey_id: number;
  status: string;
  completion_percent: number;
  started_at: string;
  completed_at?: string;
  comment_count?: number;
  like_count?: number;
}

// ================================================================
// DTOs POUR LES REQUÊTES API
// ================================================================
export enum TargetType {
  SURVEY = 'survey',
  SURVEY_ANALYSIS = 'survey_analysis',
  USER_SURVEY = 'user_survey',
  COMMENT = 'comment'
}

export enum SortOrder {
  NEWEST = 'newest',
  OLDEST = 'oldest',
  MOST_LIKED = 'most_liked',
  TRENDING = 'trending'
}

export interface GetCommentsQuery {
  sort?: SortOrder;
  limit?: number;
  offset?: number;
  includeReplies?: boolean;
}

export interface CommentsResponse {
  comments: Comment[];
  total: number;
  hasMore: boolean;
  pagination: {
    limit: number;
    offset: number;
    totalPages: number;
    currentPage: number;
  };
}

export interface CreateCommentDto {
  content: string;
  targetType: TargetType;
  targetId: number;
  parentId?: number;
}

export interface CreateLikeDto {
  targetType: TargetType;  // ✅ camelCase avec enum
  targetId: number;        // ✅ camelCase
}

export interface LikeResponse {
  liked: boolean;
  likeCount: number;
  message?: string;
}

export interface SocialStats {
  totalComments: number;
  totalLikes: number;
  userComments: number;
  uniqueContributors: number;
  userLikes: number;
  avgCommentsPerDay: number;
  topContributors: Array<{
    user: Author;
    commentCount: number;
    likeCount: number;
    totalEngagement: number;
  }>;
  popularContent: Array<{
    id: number;
    type: string;
    title: string;
    commentCount: number;
    likeCount: number;
    engagementScore: number;
  }>;
}

export interface PopularContent {
  id: number;
  type: string;
  title: string;
  description?: string;
  commentCount: number;
  likeCount: number;
  engagementScore: number;
  createdAt: string;
  author?: Author;
}


export interface RealtimeStats {
  activeSessions: number;
  commentsToday: number;
  likesToday: number;
  pendingModeration: number;
  flaggedComments: number;
  recentActivity: Array<{
    id: number;
    type: 'comment' | 'like';
    userId: number;
    userName: string;
    targetType: string;
    targetId: number;
    createdAt: string;
  }>;
}



// ================================================================
// SERVICE SOCIAL PRINCIPAL - 100% BACKEND
// ================================================================
@Injectable({
  providedIn: 'root'
})
export class SocialService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/social`;

  // État
  private socialStatsSubject = new BehaviorSubject<SocialStats | null>(null);
  public readonly socialStats$ = this.socialStatsSubject.asObservable();

  // ================================================================
  // APIS PRINCIPALES - CONNEXION DIRECTE AU BACKEND
  // ================================================================

  /**
   * Récupérer les statistiques sociales globales
   */
  getGlobalStats(): Observable<SocialStats> {
    return this.http.get<SocialStats>(`${this.baseUrl}/stats`).pipe(
      tap(stats => {
        console.log('Stats globales reçues:', stats);
        this.socialStatsSubject.next(stats);
      }),
      catchError(error => {
        console.error('Erreur stats globales:', error);
        throw error;
      })
    );
  }

  /**
   * Récupérer TOUS les commentaires (API globale)
   */
  getAllCommentsGlobal(limit = 100, offset = 0, targetType?: string): Observable<CommentsResponse> {
    let params = new HttpParams()
      .set('limit', limit.toString())
      .set('offset', offset.toString());

    if (targetType) {
      params = params.set('target_type', targetType);
    }

    console.log('Appel API globale commentaires:', `${this.baseUrl}/comments/all`);

    return this.http.get<CommentsResponse>(`${this.baseUrl}/comments/all`, { params })
      .pipe(
        tap(response => {
          console.log('API globale - commentaires récupérés:', response);
          console.log(`Total: ${response.total}, Dans cette page: ${response.comments.length}`);
        }),
        map(response => ({
          ...response,
          comments: response.comments.map(comment => this.adaptCommentFormat(comment))
        })),
        catchError(error => {
          console.error('Erreur API globale commentaires:', error);
          throw error;
        })
      );
  }

  /**
   * Récupérer les commentaires d'un contenu spécifique
   */
  getComments(
    targetType: string,
    targetId: number,
    query: GetCommentsQuery = {}
  ): Observable<CommentsResponse> {
    const { limit = 20, offset = 0, sort } = query;

    let params = new HttpParams()
      .set('limit', limit.toString())
      .set('offset', offset.toString());

    if (sort) params = params.set('sort', sort);

    const url = `${this.baseUrl}/comments/${targetType}/${targetId}`;
    console.log('Récupération commentaires:', url);

    return this.http.get<CommentsResponse>(url, { params }).pipe(
      tap(response => {
        console.log(`Commentaires reçus pour ${targetType}/${targetId}:`, response);
      }),
      map(response => ({
        ...response,
        comments: response.comments.map(comment => this.adaptCommentFormat(comment))
      })),
      catchError(error => {
        console.error(`Erreur commentaires ${targetType}/${targetId}:`, error);
        throw error;
      })
    );
  }

  /**
   * Récupérer le contenu le plus engageant
   */
  getMostEngagingContent(limit = 10): Observable<PopularContent[]> {
    console.log(`Récupération contenu populaire (limit: ${limit})`);

    return this.http.get<PopularContent[]>(`${this.baseUrl}/analytics/popular-content`, {
      params: { limit: limit.toString() }
    }).pipe(
      tap(content => {
        console.log('Contenu populaire reçu:', content);
      }),
      catchError(error => {
        console.error('Erreur contenu populaire:', error);
        throw error;
      })
    );
  }

  /**
   * Récupérer les tendances d'engagement
   */
  getEngagementTrends(days = 30): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/analytics/engagement-trends`, {
      params: { days: days.toString() }
    }).pipe(
      tap(trends => {
        console.log(`Tendances d'engagement (${days} jours):`, trends);
      }),
      catchError(error => {
        console.error('Erreur tendances engagement:', error);
        throw error;
      })
    );
  }

  /**
   * Récupérer le contenu trending
   */
  getTrendingContent(limit = 10): Observable<PopularContent[]> {
    return this.http.get<PopularContent[]>(`${this.baseUrl}/feed/trending`, {
      params: { limit: limit.toString() }
    }).pipe(
      tap(content => {
        console.log('Contenu trending reçu:', content);
      }),
      catchError(error => {
        console.error('Erreur contenu trending:', error);
        throw error;
      })
    );
  }

  /**
   * Récupérer le contenu avec commentaires
   */
  getContentWithComments(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/content/with-comments`).pipe(
      tap(content => {
        console.log('Contenu avec commentaires:', content);
      }),
      catchError(error => {
        console.error('Erreur contenu avec commentaires:', error);
        throw error;
      })
    );
  }

  // ================================================================
  // APIS POUR LES LISTES DE CONTENU
  // ================================================================

  /**
   * Récupérer tous les sondages
   */
  getSurveys(limit = 50): Observable<Survey[]> {
    return this.http.get<any>(`${environment.apiUrl}/surveys`, {
      params: { limit: limit.toString() }
    }).pipe(
      map(response => {
        const surveys = response.surveys || response.data || response;
        console.log('Sondages récupérés:', surveys?.length || 0);
        return surveys || [];
      }),
      catchError(error => {
        console.error('Erreur récupération sondages:', error);
        throw error;
      })
    );
  }

  /**
   * Récupérer toutes les analyses
   */
  getAnalyses(limit = 50): Observable<SurveyAnalysis[]> {
    return this.http.get<any>(`${environment.apiUrl}/survey-analyses`, {
      params: { limit: limit.toString() }
    }).pipe(
      map(response => {
        const analyses = response.analyses || response.data || response;
        console.log('Analyses récupérées:', analyses?.length || 0);
        return analyses || [];
      }),
      catchError(error => {
        console.error('Erreur récupération analyses:', error);
        throw error;
      })
    );
  }

  /**
   * Récupérer toutes les participations utilisateur
   */
  getUserSurveys(limit = 50): Observable<UserSurvey[]> {
    return this.http.get<any>(`${environment.apiUrl}/user-surveys`, {
      params: { limit: limit.toString() }
    }).pipe(
      map(response => {
        const userSurveys = response.userSurveys || response.data || response;
        console.log('Participations récupérées:', userSurveys?.length || 0);
        return userSurveys || [];
      }),
      catchError(error => {
        console.error('Erreur récupération participations:', error);
        throw error;
      })
    );
  }

  // ================================================================
  // ACTIONS UTILISATEUR
  // ================================================================

  /**
   * Toggle like sur un contenu
   */
  toggleLike(likeData: CreateLikeDto): Observable<LikeResponse> {
    return this.http.post<LikeResponse>(`${this.baseUrl}/likes/toggle`, likeData).pipe(
      tap(response => {
        console.log('Like togglé:', response);
      }),
      catchError(error => {
        console.error('Erreur toggle like:', error);
        throw error;
      })
    );
  }


  /**
   * ✅ AJOUTEZ CETTE MÉTHODE ICI
   * Vérifier si l'utilisateur a liké un contenu
   */
  checkLikeStatus(targetType: TargetType, targetId: number): Observable<{ isLiked: boolean }> {
    const url = `${this.baseUrl}/likes/check/${targetType}/${targetId}`;
    console.log('Vérification statut like:', url);

    return this.http.get<{ isLiked: boolean }>(url).pipe(
      tap(response => {
        console.log(`Statut like pour ${targetType}/${targetId}:`, response);
      }),
      catchError(error => {
        console.error('Erreur vérification like:', error);
        // Retourner false en cas d'erreur (utilisateur non connecté)
        return of({ isLiked: false });
      })
    );
  }


  /**
   * Créer un commentaire
   */
  createComment(commentData: CreateCommentDto): Observable<Comment> {
    return this.http.post<Comment>(`${this.baseUrl}/comments`, commentData).pipe(
      map(comment => this.adaptCommentFormat(comment)),
      tap(comment => {
        console.log('Commentaire créé:', comment);
      }),
      catchError(error => {
        console.error('Erreur création commentaire:', error);
        throw error;
      })
    );
  }

  /**
   * Modifier un commentaire
   */
  updateComment(commentId: number, content: string): Observable<Comment> {
    return this.http.put<Comment>(`${this.baseUrl}/comments/${commentId}`, { content }).pipe(
      map(comment => this.adaptCommentFormat(comment)),
      tap(comment => {
        console.log('Commentaire modifié:', comment);
      }),
      catchError(error => {
        console.error('Erreur modification commentaire:', error);
        throw error;
      })
    );
  }

  /**
   * Supprimer un commentaire
   */
  deleteComment(commentId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/comments/${commentId}`).pipe(
      tap(() => {
        console.log('Commentaire supprimé:', commentId);
      }),
      catchError(error => {
        console.error('Erreur suppression commentaire:', error);
        throw error;
      })
    );
  }

  // ================================================================
  // MÉTHODES DE MODÉRATION
  // ================================================================

  /**
   * Approuver un commentaire
   */
  approveComment(commentId: number): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/comments/${commentId}/approve`, {}).pipe(
      tap(response => {
        console.log('Commentaire approuvé:', response);
      }),
      catchError(error => {
        console.error('Erreur approbation commentaire:', error);
        throw error;
      })
    );
  }

  /**
   * Signaler un commentaire
   */
  flagComment(commentId: number): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/comments/${commentId}/flag`, {}).pipe(
      tap(response => {
        console.log('Commentaire signalé:', response);
      }),
      catchError(error => {
        console.error('Erreur signalement commentaire:', error);
        throw error;
      })
    );
  }

  /**
   * Retirer le signalement d'un commentaire
   */
  unflagComment(commentId: number): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/comments/${commentId}/unflag`, {}).pipe(
      tap(response => {
        console.log('Signalement retiré:', response);
      }),
      catchError(error => {
        console.error('Erreur retrait signalement:', error);
        throw error;
      })
    );
  }

  /**
   * Épingler un commentaire
   */
  pinComment(commentId: number): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/comments/${commentId}/pin`, {}).pipe(
      tap(response => {
        console.log('Commentaire épinglé:', response);
      }),
      catchError(error => {
        console.error('Erreur épinglage commentaire:', error);
        throw error;
      })
    );
  }

  // ================================================================
  // UTILITAIRES DE FORMATAGE
  // ================================================================

  /**
   * Adapter le format des commentaires du backend vers le frontend
   */
  private adaptCommentFormat(comment: any): Comment {
    return {
      id: comment.id,
      content: comment.content,
      user_id: comment.user_id || comment.userId,
      target_type: comment.target_type || comment.targetType,
      target_id: comment.target_id || comment.targetId,
      parent_id: comment.parent_id || comment.parentId,
      depth: comment.depth || 0,
      like_count: comment.like_count || comment.likeCount || 0,
      reply_count: comment.reply_count || comment.replyCount || 0,
      is_approved: comment.is_approved ?? comment.isApproved ?? true,
      is_flagged: comment.is_flagged ?? comment.isFlagged ?? false,
      created_at: comment.created_at || comment.createdAt,
      updated_at: comment.updated_at || comment.updatedAt,
      is_pinned: comment.is_pinned || false,

      author: this.adaptAuthorFormat(comment.author || comment.user),
      isLikedByUser: comment.isLikedByUser || false,
      canEdit: comment.canEdit || false,
      canDelete: comment.canDelete || false,
      replies: comment.replies?.map((reply: any) => this.adaptCommentFormat(reply)) || []
    };
  }

  /**
   * Adapter le format des auteurs
   */
  private adaptAuthorFormat(author: any): Author {
    if (!author) {
      return {
        id: 0,
        name: 'Utilisateur inconnu',
        firstName: 'Inconnu',
        lastName: '',
        level: 1,
        xp: 0
      };
    }

    return {
      id: author.id,
      name: author.name || `${author.firstname || author.firstName || ''} ${author.lastname || author.lastName || ''}`.trim(),
      firstName: author.firstname || author.firstName || 'Utilisateur',
      lastName: author.lastname || author.lastName || '',
      level: author.level || Math.floor((author.xp || 0) / 100) + 1,
      xp: author.xp || 0,
      avatar: author.avatar
    };
  }

  // ================================================================
  // MÉTHODES UTILITAIRES PUBLIQUES
  // ================================================================

  getRelativeTime(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'À l\'instant';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}j`;

    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short'
    });
  }

  formatCount(count: number): string {
    if (count < 1000) return count.toString();
    if (count < 1000000) return `${(count / 1000).toFixed(1)}k`;
    return `${(count / 1000000).toFixed(1)}M`;
  }

  calculateEngagementScore(likes: number, comments: number, views: number = 1): number {
    return Math.round(((likes * 1 + comments * 2) / Math.max(views, 1)) * 100);
  }

  getTargetTypeIcon(targetType: string): string {
    const icons: Record<string, string> = {
      'survey': 'poll',
      'survey_analysis': 'analytics',
      'user_survey': 'assignment',
      'comment': 'comment'
    };
    return icons[targetType] || 'help';
  }

  getTargetTypeLabel(targetType: string): string {
    const labels: Record<string, string> = {
      'survey': 'Sondage',
      'survey_analysis': 'Analyse',
      'user_survey': 'Participation',
      'comment': 'Commentaire'
    };
    return labels[targetType] || 'Contenu';
  }





  /**
   * Récupérer les statistiques temps réel
   */
  getRealtimeStats(): Observable<RealtimeStats> {
    return this.http.get<RealtimeStats>(`${this.baseUrl}/stats/realtime`).pipe(
      tap(stats => {
        console.log('Stats temps réel reçues:', stats);
      }),
      catchError(error => {
        console.error('Erreur stats temps réel:', error);
        // Retourner des valeurs par défaut en cas d'erreur
        return of({
          activeSessions: 0,
          commentsToday: 0,
          likesToday: 0,
          pendingModeration: 0,
          flaggedComments: 0,
          recentActivity: []
        });
      })
    );
  }


// ===== AJOUTER dans projects/shared-services/src/lib/social/social.service.ts =====

  /**
   * Supprimer un commentaire (Admin)
   */
  deleteCommentAdmin(commentId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/comments/admin/${commentId}`).pipe(
      tap(() => {
        console.log('Commentaire supprimé (admin):', commentId);
      }),
      catchError(error => {
        console.error('Erreur suppression commentaire:', error);
        throw error;
      })
    );
  }

  /**
   * Supprimer plusieurs commentaires en masse (Admin)
   */
  deleteCommentsBulk(ids: number[]): Observable<{ deleted: number; failed: number }> {
    return this.http.delete<{ deleted: number; failed: number }>(
      `${this.baseUrl}/comments/admin/bulk`,
      { body: { ids } }
    ).pipe(
      tap(result => {
        console.log('Suppression en masse:', result);
      }),
      catchError(error => {
        console.error('Erreur suppression en masse:', error);
        throw error;
      })
    );
  }


}
