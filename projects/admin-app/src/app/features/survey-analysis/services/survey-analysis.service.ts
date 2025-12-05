// ================================================================
// SERVICE - SURVEY ANALYSIS (CORRIGÉ)
// projects/admin-app/src/app/features/survey-analysis/services/survey-analysis.service.ts
// ================================================================

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import {
  SurveyAnalysis,
  GenerateAnalysisDto,
  UpdateAnalysisDto,
  AnalysisFilters,
  AnalysisListResponse,
  GenerateAnalysisResponse,
  AnalysisStats,
  BulkOperationResponse
} from '../models/survey-analysis.model';

@Injectable({
  providedIn: 'root'
})
export class SurveyAnalysisService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/admin/survey-analyses`;

  // ===== GÉNÉRATION =====

  generateAnalyses(dto: GenerateAnalysisDto): Observable<GenerateAnalysisResponse> {
    return this.http.post<GenerateAnalysisResponse>(`${this.baseUrl}/generate`, dto); // ✅ CORRIGÉ
  }

  // ===== CRUD =====

  getAll(filters: AnalysisFilters = {}): Observable<AnalysisListResponse> {
    let params = new HttpParams();

    if (filters.search) {
      params = params.set('search', filters.search);
    }
    if (filters.surveyId) {
      params = params.set('surveyId', filters.surveyId.toString());
    }
    if (filters.categoryId) {
      params = params.set('categoryId', filters.categoryId.toString());
    }
    // ✅ IMPORTANT: isPublished peut être false
    if (filters.isPublished !== undefined) {
      params = params.set('isPublished', filters.isPublished.toString());
    }
    if (filters.sortBy) {
      params = params.set('sortBy', filters.sortBy);
    }
    if (filters.page) {
      params = params.set('page', filters.page.toString());
    }
    if (filters.limit) {
      params = params.set('limit', filters.limit.toString());
    }

    // ✅ Log pour debug
    console.log('📤 API call:', this.baseUrl, 'params:', params.toString());

    return this.http.get<AnalysisListResponse>(this.baseUrl, { params }).pipe(
      tap(response => console.log('📥 API response:', response))
    );
  }

  getOne(id: number): Observable<SurveyAnalysis> {
    return this.http.get<SurveyAnalysis>(`${this.baseUrl}/${id}`); // ✅ CORRIGÉ
  }

  update(id: number, dto: UpdateAnalysisDto): Observable<SurveyAnalysis> {
    return this.http.put<SurveyAnalysis>(`${this.baseUrl}/${id}`, dto); // ✅ CORRIGÉ
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`); // ✅ CORRIGÉ
  }

  // ===== PUBLICATION =====

  publish(id: number): Observable<SurveyAnalysis> {
    return this.http.put<SurveyAnalysis>(`${this.baseUrl}/${id}/publish`, {}); // ✅ CORRIGÉ
  }

  unpublish(id: number): Observable<SurveyAnalysis> {
    return this.http.put<SurveyAnalysis>(`${this.baseUrl}/${id}/unpublish`, {}); // ✅ CORRIGÉ
  }

  bulkPublish(ids: number[]): Observable<BulkOperationResponse> {
    return this.http.put<BulkOperationResponse>(`${this.baseUrl}/bulk/publish`, { ids }); // ✅ CORRIGÉ
  }

  bulkDelete(ids: number[]): Observable<BulkOperationResponse> {
    return this.http.delete<BulkOperationResponse>(`${this.baseUrl}/bulk/delete`, { // ✅ CORRIGÉ
      body: { ids }
    });
  }

  // ===== STATISTIQUES =====

  getStats(surveyId?: number): Observable<AnalysisStats> {
    let params = new HttpParams();
    if (surveyId) {
      params = params.set('surveyId', surveyId.toString());
    }

    return this.http.get<AnalysisStats>(`${this.baseUrl}/stats`, { params }); // ✅ CORRIGÉ
  }

  updateScores(): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(
      `${this.baseUrl}/update-scores`,
      {}
    );
  }

  preview(id: number): Observable<SurveyAnalysis> {
    return this.http.get<SurveyAnalysis>(`${this.baseUrl}/${id}/preview`); // ✅ CORRIGÉ
  }
}
