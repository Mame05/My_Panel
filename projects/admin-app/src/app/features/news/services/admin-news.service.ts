import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@env/admin';
import { Observable } from 'rxjs';
import { NewsStats } from '../models/news-stats.model';
import { PaginatedResponse } from '../models/paginated-response.model';
import { Article } from '../models/new-articles.model';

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
    return this.http.patch(`${this.apiUrl}/news/${id}/toggle-featured`, {});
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
  
}
