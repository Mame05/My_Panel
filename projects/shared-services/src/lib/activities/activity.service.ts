// src/app/features/activities/services/activity.service.ts
// ================================================================
// SERVICE ACTIVITY - API + State Management (Signals)
// ================================================================

import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap, catchError, of, finalize } from 'rxjs';

import {
  Activity,
  ActivityType,
  ActivityQueryParams,
  PaginatedResponse,
  ApiResponse,
  ParticipateActivityDto,
  ParticipateResponse,
  UserParticipation,
  ActivityStatistics,
  PaginationMeta,
} from '@services/activities/models/activity.models';

import {environment} from '@env/admin';

@Injectable({
  providedIn: 'root',
})
export class ActivityService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/activities`;

  // ================================================================
  // STATE (Signals)
  // ================================================================

  // Liste des activités
  private _activities = signal<Activity[]>([]);
  private _featuredActivities = signal<Activity[]>([]);
  private _meta = signal<PaginationMeta | null>(null);

  // Activité courante
  private _currentActivity = signal<Activity | null>(null);
  private _currentParticipation = signal<UserParticipation | null>(null);

  // UI State
  private _loading = signal(false);
  private _submitting = signal(false);
  private _error = signal<string | null>(null);

  // Signals publics (readonly)
  readonly activities = this._activities.asReadonly();
  readonly featuredActivities = this._featuredActivities.asReadonly();
  readonly meta = this._meta.asReadonly();
  readonly currentActivity = this._currentActivity.asReadonly();
  readonly currentParticipation = this._currentParticipation.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly submitting = this._submitting.asReadonly();
  readonly error = this._error.asReadonly();

  // Computed
  readonly hasMore = computed(() => {
    const meta = this._meta();
    return meta ? meta.page < meta.totalPages : false;
  });

  readonly totalActivities = computed(() => this._meta()?.total ?? 0);

  readonly quizzes = computed(() =>
    this._activities().filter(a => a.type === ActivityType.QUIZ)
  );

  readonly votes = computed(() =>
    this._activities().filter(a => a.type === ActivityType.VOTE)
  );

  readonly debates = computed(() =>
    this._activities().filter(a => a.type === ActivityType.DEBATE)
  );

  // ================================================================
  // API CALLS
  // ================================================================

  /**
   * Liste des activités avec filtres
   */
  getActivities(params: ActivityQueryParams = {}): Observable<PaginatedResponse<Activity>> {
    this._loading.set(true);
    this._error.set(null);

    const httpParams = this.buildParams(params);

    return this.http.get<PaginatedResponse<Activity>>(this.baseUrl, { params: httpParams }).pipe(
      tap(response => {
        if (params.page && params.page > 1) {
          // Append pour pagination infinie
          this._activities.update(current => [...current, ...response.data]);
        } else {
          // Remplacer pour nouvelle recherche
          this._activities.set(response.data);
        }
        this._meta.set(response.meta);
      }),
      catchError(error => {
        this._error.set(error.error?.message || 'Erreur lors du chargement');
        return of({ success: false, data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } });
      }),
      finalize(() => this._loading.set(false))
    );
  }

  /**
   * Activités populaires/featured
   */
  getFeaturedActivities(limit = 5): Observable<ApiResponse<Activity[]>> {
    return this.http
      .get<ApiResponse<Activity[]>>(`${this.baseUrl}/featured`, {
        params: { limit: limit.toString() },
      })
      .pipe(
        tap(response => {
          this._featuredActivities.set(response.data);
        }),
        catchError(error => {
          console.error('Error loading featured activities:', error);
          return of({ success: false, data: [] });
        })
      );
  }

  /**
   * Détail d'une activité par ID
   */
  getActivityById(id: number): Observable<ApiResponse<Activity>> {
    this._loading.set(true);
    this._error.set(null);

    return this.http.get<ApiResponse<Activity>>(`${this.baseUrl}/${id}`).pipe(
      tap(response => {
        this._currentActivity.set(response.data);
      }),
      catchError(error => {
        this._error.set(error.error?.message || 'Activité non trouvée');
        return of({ success: false, data: null as any });
      }),
      finalize(() => this._loading.set(false))
    );
  }

  /**
   * Vérifier si l'utilisateur a participé
   */
  checkParticipation(activityId: number): Observable<{ success: boolean; hasParticipated: boolean }> {
    return this.http.get<{ success: boolean; hasParticipated: boolean }>(
      `${this.baseUrl}/${activityId}/check`
    );
  }

  /**
   * Récupérer ma participation
   */
  getMyParticipation(activityId: number): Observable<ApiResponse<UserParticipation | null>> {
    return this.http
      .get<ApiResponse<UserParticipation | null>>(`${this.baseUrl}/${activityId}/participation`)
      .pipe(
        tap(response => {
          this._currentParticipation.set(response.data);
        })
      );
  }

  /**
   * Participer à une activité
   */
  participate(activityId: number, dto: ParticipateActivityDto): Observable<ParticipateResponse> {
    this._submitting.set(true);
    this._error.set(null);

    return this.http
      .post<ParticipateResponse>(`${this.baseUrl}/${activityId}/participate`, dto)
      .pipe(
        tap(response => {
          // Mettre à jour la participation
          if (response.participation) {
            this._currentParticipation.set({
              id: response.participation.id,
              score: response.participation.score,
              correctAnswers: response.participation.correctAnswers,
              totalQuestions: response.participation.totalQuestions,
              pointsAwarded: response.rewards.points,
              xpAwarded: response.rewards.xp,
              completedAt: response.participation.completedAt,
            });
          }

          // Mettre à jour le compteur de participants
          this._currentActivity.update(activity => {
            if (activity) {
              return {
                ...activity,
                currentParticipants: activity.currentParticipants + 1,
              };
            }
            return activity;
          });
        }),
        catchError(error => {
          this._error.set(error.error?.message || 'Erreur lors de la participation');
          throw error;
        }),
        finalize(() => this._submitting.set(false))
      );
  }

  /**
   * Statistiques d'une activité
   */
  getActivityStats(activityId: number): Observable<ApiResponse<ActivityStatistics>> {
    return this.http.get<ApiResponse<ActivityStatistics>>(
      `${this.baseUrl}/admin/${activityId}/stats`
    );
  }

  // ================================================================
  // HELPERS
  // ================================================================

  /**
   * Construire les paramètres HTTP
   */
  private buildParams(params: ActivityQueryParams): HttpParams {
    let httpParams = new HttpParams();

    if (params.page) httpParams = httpParams.set('page', params.page.toString());
    if (params.limit) httpParams = httpParams.set('limit', params.limit.toString());
    if (params.type) httpParams = httpParams.set('type', params.type);
    if (params.status) httpParams = httpParams.set('status', params.status);
    if (params.search) httpParams = httpParams.set('search', params.search);
    if (params.sortBy) httpParams = httpParams.set('sortBy', params.sortBy);
    if (params.sortOrder) httpParams = httpParams.set('sortOrder', params.sortOrder);
    if (params.activeOnly) httpParams = httpParams.set('activeOnly', 'true');

    return httpParams;
  }

  /**
   * Charger plus d'activités (pagination)
   */
  loadMore(params: ActivityQueryParams = {}): void {
    const currentMeta = this._meta();
    if (currentMeta && currentMeta.page < currentMeta.totalPages) {
      this.getActivities({ ...params, page: currentMeta.page + 1 }).subscribe();
    }
  }

  /**
   * Rafraîchir la liste
   */
  refresh(params: ActivityQueryParams = {}): void {
    this.getActivities({ ...params, page: 1 }).subscribe();
  }

  /**
   * Réinitialiser l'état
   */
  resetState(): void {
    this._activities.set([]);
    this._featuredActivities.set([]);
    this._meta.set(null);
    this._currentActivity.set(null);
    this._currentParticipation.set(null);
    this._error.set(null);
  }

  /**
   * Réinitialiser l'activité courante
   */
  resetCurrentActivity(): void {
    this._currentActivity.set(null);
    this._currentParticipation.set(null);
  }

  /**
   * Définir l'activité courante (depuis cache)
   */
  setCurrentActivity(activity: Activity): void {
    this._currentActivity.set(activity);
  }

  // ================================================================
  // UTILITAIRES
  // ================================================================

  /**
   * Obtenir l'icône selon le type
   */
  getTypeIcon(type: ActivityType): string {
    switch (type) {
      case ActivityType.QUIZ:
        return 'quiz';
      case ActivityType.VOTE:
        return 'how_to_vote';
      case ActivityType.DEBATE:
        return 'forum';
      default:
        return 'extension';
    }
  }

  /**
   * Obtenir le label selon le type
   */
  getTypeLabel(type: ActivityType): string {
    switch (type) {
      case ActivityType.QUIZ:
        return 'Quiz';
      case ActivityType.VOTE:
        return 'Vote';
      case ActivityType.DEBATE:
        return 'Débat';
      default:
        return 'Activité';
    }
  }

  /**
   * Obtenir la couleur selon le type
   */
  getTypeColor(type: ActivityType): string {
    switch (type) {
      case ActivityType.QUIZ:
        return '#9c27b0'; // Purple
      case ActivityType.VOTE:
        return '#2196f3'; // Blue
      case ActivityType.DEBATE:
        return '#ff9800'; // Orange
      default:
        return '#757575';
    }
  }

  /**
   * Calculer le temps estimé
   */
  getEstimatedTime(activity: Activity): string {
    const duration = activity.content?.estimatedDuration;
    if (duration) {
      return `${duration} min`;
    }

    // Estimation par défaut selon le type
    switch (activity.type) {
      case ActivityType.QUIZ:
        const questions = activity.content?.questions?.length || 0;
        return `~${Math.max(1, Math.ceil(questions * 0.5))} min`;
      case ActivityType.VOTE:
        return '~1 min';
      case ActivityType.DEBATE:
        return '~2 min';
      default:
        return '~2 min';
    }
  }
}
