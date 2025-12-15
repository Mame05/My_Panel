import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@env/admin';
import { Observable } from 'rxjs';
import { NewsStats } from '../models/news-stats.model';
import { PaginatedResponse } from '../models/paginated-response.model';
import { Article } from '../models/new-articles.model';

export interface Articles {
  id?: number;
  tenant_id?: number;
  
  // Informations principales
  title: string;
  slug: string;
  excerpt?: string | null;
  content: string;
  
  // Images
  cover_image_url?: string | null;
  cover_image_public_id?: string | null;
  
  // Taxonomie (ATTENTION: category est singulier dans le modèle)
  category: string | { slug: string; name?: string; count?: number };  // Singulier, pas categories
  tags?: string[];
  
  // Publication
  status: 'draft' | 'review' | 'published';
  published_at?: string | null;
  featured?: boolean;
  
  // Statistiques (lecture seule)
  view_count?: number;
  like_count?: number;
  comment_count?: number;
  share_count?: number;
  
  // Métadonnées
  created_by?: number;
  createdAt?: string;
  updatedAt?: string;
}

// Interface pour la réponse API
export interface ArticleResponse {
  success: boolean;
  data: Articles;
  message?: string;
}

export interface ArticlesListResponse {
  success: boolean;
  data: Articles[];
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// Interface pour l'upload d'images
export interface UploadResponse {
  success: boolean;
  data: {
    url: string;
    publicId: string;
  };
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AdminNewsService {

  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // STATISTIQUES GLOBALES
  getStats(): Observable<{ success: boolean; data: NewsStats }> {
    return this.http.get<{ success: boolean; data: NewsStats }>(`${this.apiUrl}/news/admin/stats`);
  }

  // TENDANCES (articles / likes / commentaires)
  getTrends(days: number): Observable<{ success: boolean; data: any[] }> {
    const params = new HttpParams().set('days', days.toString());
    return this.http.get<{ success: boolean; data: any[] }>(`${this.apiUrl}/news/admin/trends`, { params });
  }

  // Liste complète des articles incluant les brouillons et archivés
  findAllAdmin(params?: any): Observable<PaginatedResponse<Article>> {
    return this.http.get<PaginatedResponse<Article>>(`${this.apiUrl}/news/admin/all`, {params});
  }

  publish(id: number) {
    return this.http.post(`${this.apiUrl}/news/${id}/publish`, {});
  }

  unpublish(id: number) {
    return this.http.post(`${this.apiUrl}/news/${id}/unpublish`, {});
  }

  archive(id: number) {
    return this.http.post(`${this.apiUrl}/news/${id}/archive`, {});
  }

  toggleFeatured(id: number) {
    return this.http.post(`${this.apiUrl}/news/${id}/toggle-featured`, {});
  }

  delete(id: number) {
    return this.http.delete(`${this.apiUrl}/news/${id}`);
  }

bulkPublish(ids: number[]) {
  return this.http.post(`${this.apiUrl}/news/bulk/publish`, { ids });
}

bulkArchive(ids: number[]) {
  return this.http.post(`${this.apiUrl}/news/bulk/archive`, { ids });
}

bulkDelete(ids: number[]) {
  return this.http.post(`${this.apiUrl}/news/bulk/delete`, { ids });
}

/** 
  * ARTICLE - FORM
*/
  // LISTE DES ARTIVLES PUBLIéS 

 findByIdAdmin(id: number): Observable<{ success: boolean; data: Articles }> {
    return this.http.get<{ success: boolean; data: Articles }>(`${this.apiUrl}/news/admin/${id}`);
  }

  // CREER UN ARTICLE
  createArticle(article: Articles) {
    return this.http.post<{ success: boolean }>(`${this.apiUrl}/news`, article);
  }

  updateArticle(id: number, article: Articles) {
    return this.http.patch<{ success: boolean }>(`${this.apiUrl}/news/${id}`, article);
  }

  uploadCover(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ success: boolean; data: { url: string; publicId: string } }>(
      `${this.apiUrl}/news/upload-cover`,
      formData,
      { reportProgress: true, observe: 'events' }
    );
  }

  deleteCover(publicId: string) {
    return this.http.delete<{ success: boolean }>(`${this.apiUrl}/delete-cover/${encodeURIComponent(publicId)}`);
  }
  
}
