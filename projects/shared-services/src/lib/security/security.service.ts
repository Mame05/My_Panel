// ================================================================
// SECURITY SERVICE
// ================================================================
// Fichier: projects/shared-services/src/lib/security/security.service.ts

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/admin';

@Injectable({
  providedIn: 'root'
})
export class SecurityService {
  private readonly apiUrl = `${environment.apiUrl}/security`;

  constructor(private http: HttpClient) {}

  getDashboard(): Observable<any> {
    return this.http.get(`${this.apiUrl}/dashboard`);
  }

  getFraudDetection(page = 1, limit = 20): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());
    return this.http.get(`${this.apiUrl}/fraud-detection`, { params });
  }

  blockIP(ip: string, reason: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/fraud-detection/block-ip`, { ip, reason });
  }

  getActiveSessions(page = 1, limit = 50, suspicious?: boolean): Observable<any> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());
    if (suspicious !== undefined) {
      params = params.set('suspicious', suspicious.toString());
    }
    return this.http.get(`${this.apiUrl}/sessions`, { params });
  }

  terminateSession(sessionId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/sessions/${sessionId}/terminate`, {});
  }

  getSecurityEvents(page = 1, limit = 50, filters?: any): Observable<any> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());
    if (filters?.severity) params = params.set('severity', filters.severity);
    if (filters?.resolved !== undefined) params = params.set('resolved', filters.resolved);
    return this.http.get(`${this.apiUrl}/events`, { params });
  }

  resolveEvent(eventId: number, data: { notes?: any }): Observable<any> {
    return this.http.put(`${this.apiUrl}/events/${eventId}/resolve`, data);
  }

  getFraudRules(): Observable<any> {
    return this.http.get(`${this.apiUrl}/rules`);
  }

  createFraudRule(rule: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/rules`, rule);
  }

  updateFraudRule(id: number, rule: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/rules/${id}`, rule);
  }

  getSuspiciousAccounts(page = 1, limit = 20): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());
    return this.http.get(`${this.apiUrl}/suspicious-accounts`, { params });
  }

  // Audit Logs - IMPORTANT: Les paramètres doivent être des nombres
  getAuditLogs(page: number = 1, limit: number = 50, filters?: any): Observable<any> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    if (filters?.action && filters.action !== 'all') {
      params = params.set('action', filters.action);
    }
    if (filters?.userId) {
      params = params.set('userId', filters.userId.toString());
    }

    return this.http.get(`${this.apiUrl}/audit-logs`, { params });
  }

}
