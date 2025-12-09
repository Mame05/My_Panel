// src/app/features/news/services/news.service.ts

import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap, catchError, of } from 'rxjs';

import {
  NewsArticle,
  NewsCategory,
  NewsQueryParams,
  NewsPaginatedResponse,
  NewsLikeResponse
} from './models/news.models';
import {environment} from '@env/admin';

@Injectable({
  providedIn: 'root'
})
export class NewsService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/news`;

  // ═══════════════════════════════════════════════════════════
  // STATE (Signals)
  // ═══════════════════════════════════════════════════════════

  private _articles = signal<NewsArticle[]>([]);
  private _featuredArticles = signal<NewsArticle[]>([]);
  private _categories = signal<NewsCategory[]>([]);
  private _currentArticle = signal<NewsArticle | null>(null);
  private _loading = signal(false);
  private _error = signal<string | null>(null);
  private _meta = signal<NewsPaginatedResponse['meta'] | null>(null);

  // Public readonly signals
  readonly articles = this._articles.asReadonly();
  readonly featuredArticles = this._featuredArticles.asReadonly();
  readonly categories = this._categories.asReadonly();
  readonly currentArticle = this._currentArticle.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly meta = this._meta.asReadonly();

  // Computed
  readonly hasMore = computed(() => this._meta()?.hasNext ?? false);
  readonly totalArticles = computed(() => this._meta()?.total ?? 0);

  // ═══════════════════════════════════════════════════════════
  // API CALLS
  // ═══════════════════════════════════════════════════════════

  /**
   * Récupérer la liste des articles (publiés)
   */
  getArticles(params: NewsQueryParams = {}): Observable<NewsPaginatedResponse> {
    this._loading.set(true);
    this._error.set(null);

    let httpParams = new HttpParams();

    if (params.page) httpParams = httpParams.set('page', params.page.toString());
    if (params.limit) httpParams = httpParams.set('limit', params.limit.toString());
    if (params.category) httpParams = httpParams.set('category', params.category);
    if (params.featured !== undefined) httpParams = httpParams.set('featured', params.featured.toString());
    if (params.search) httpParams = httpParams.set('search', params.search);
    if (params.sortBy) httpParams = httpParams.set('sortBy', params.sortBy);
    if (params.sortOrder) httpParams = httpParams.set('sortOrder', params.sortOrder);

    return this.http.get<NewsPaginatedResponse>(this.apiUrl, { params: httpParams }).pipe(
      tap(response => {
        if (params.page && params.page > 1) {
          // Append pour pagination infinie
          this._articles.update(articles => [...articles, ...response.data]);
        } else {
          this._articles.set(response.data);
        }
        this._meta.set(response.meta);
        this._loading.set(false);
      }),
      catchError(error => {
        this._error.set(error.message || 'Erreur lors du chargement des articles');
        this._loading.set(false);
        return of({ success: false, data: [], meta: null } as any);
      })
    );
  }

  /**
   * Récupérer les articles mis en avant
   */
  getFeaturedArticles(limit = 5): Observable<{ success: boolean; data: NewsArticle[] }> {
    return this.http.get<{ success: boolean; data: NewsArticle[] }>(
      `${this.apiUrl}/featured`,
      { params: { limit: limit.toString() } }
    ).pipe(
      tap(response => {
        this._featuredArticles.set(response.data);
      }),
      catchError(error => {
        console.error('Erreur featured articles:', error);
        return of({ success: false, data: [] });
      })
    );
  }

  /**
   * Récupérer les catégories disponibles
   */
  getCategories(): Observable<{ success: boolean; data: NewsCategory[] }> {
    return this.http.get<{ success: boolean; data: NewsCategory[] }>(
      `${this.apiUrl}/categories`
    ).pipe(
      tap(response => {
        this._categories.set(response.data);
      }),
      catchError(error => {
        console.error('Erreur categories:', error);
        return of({ success: false, data: [] });
      })
    );
  }

  /**
   * Récupérer un article par son slug
   */
  getArticleBySlug(slug: string): Observable<{ success: boolean; data: NewsArticle }> {
    this._loading.set(true);

    return this.http.get<{ success: boolean; data: NewsArticle }>(
      `${this.apiUrl}/slug/${slug}`
    ).pipe(
      tap(response => {
        this._currentArticle.set(response.data);
        this._loading.set(false);
        // Incrémenter les vues
        this.incrementViews(response.data.id).subscribe();
      }),
      catchError(error => {
        this._error.set('Article non trouvé');
        this._loading.set(false);
        throw error;
      })
    );
  }

  /**
   * Récupérer un article par son ID
   */
  getArticleById(id: number): Observable<{ success: boolean; data: NewsArticle }> {
    this._loading.set(true);

    return this.http.get<{ success: boolean; data: NewsArticle }>(
      `${this.apiUrl}/${id}`
    ).pipe(
      tap(response => {
        this._currentArticle.set(response.data);
        this._loading.set(false);
        // Incrémenter les vues
        this.incrementViews(id).subscribe();
      }),
      catchError(error => {
        this._error.set('Article non trouvé');
        this._loading.set(false);
        throw error;
      })
    );
  }

  /**
   * Incrémenter le compteur de vues
   */
  incrementViews(articleId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/${articleId}/view`, {}).pipe(
      catchError(() => of(null))
    );
  }

  /**
   * Liker/Unliker un article
   */
  toggleLike(articleId: number): Observable<NewsLikeResponse> {
    return this.http.post<NewsLikeResponse>(
      `${this.apiUrl}/${articleId}/like`,
      {}
    ).pipe(
      tap(response => {
        // Mettre à jour l'article dans la liste
        this._articles.update(articles =>
          articles.map(article =>
            article.id === articleId
              ? {
                ...article,
                isLiked: response.data.liked,
                stats: { ...article.stats, likes: response.data.like_count }
              }
              : article
          )
        );

        // Mettre à jour l'article courant si c'est le même
        const current = this._currentArticle();
        if (current?.id === articleId) {
          this._currentArticle.set({
            ...current,
            isLiked: response.data.liked,
            stats: { ...current.stats, likes: response.data.like_count }
          });
        }
      })
    );
  }

  // ═══════════════════════════════════════════════════════════
  // HELPERS
  // ═══════════════════════════════════════════════════════════

  /**
   * Reset le state
   */
  resetState(): void {
    this._articles.set([]);
    this._currentArticle.set(null);
    this._error.set(null);
    this._meta.set(null);
  }

  /**
   * Charger plus d'articles (pagination)
   */
  loadMore(params: NewsQueryParams = {}): void {
    const currentMeta = this._meta();
    if (currentMeta && currentMeta.hasNext) {
      this.getArticles({
        ...params,
        page: currentMeta.page + 1
      }).subscribe();
    }
  }

  /**
   * Rafraîchir les articles
   */
  refresh(params: NewsQueryParams = {}): void {
    this.getArticles({ ...params, page: 1 }).subscribe();
  }
}
