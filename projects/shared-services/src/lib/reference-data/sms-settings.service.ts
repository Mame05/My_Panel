// ===== apps/admin-app/src/app/features/settings/services/sms-settings.service.ts =====
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {environment} from '@env/admin';


// ============================================================================
// INTERFACES
// ============================================================================

export interface SmsProviderConfig {
  provider: 'lafricamobile' | 'afriksms';
  isActive: boolean;
  priority: number;
  config: {
    accountId?: string;
    password?: string;
    apiUrl?: string;
    clientId?: string;
    apiKey?: string;
    baseUrl?: string;
  };
  defaultSender: string;
  senderMapping: Record<string, string>;
}

export interface SmsSettings {
  activeProvider: 'lafricamobile' | 'afriksms';
  fallbackEnabled: boolean;
  fallbackProvider?: 'lafricamobile' | 'afriksms';
  providers: {
    lafricamobile: SmsProviderConfig;
    afriksms: SmsProviderConfig;
  };
}

export interface SmsLog {
  id: number;
  phone: string;
  message: string;
  status: string;
  provider: string;
  provider_response?: string;
  resource_id?: string;
  sender_id?: string;
  sent_at: string;
}

export interface SmsStats {
  period: { days: number; startDate: string; endDate: string };
  total: number;
  success: number;
  failed: number;
  successRate: string;
  byProvider: Record<string, number>;
  byStatus: Record<string, number>;
}

export interface UpdateSmsSettingsDto {
  activeProvider?: 'lafricamobile' | 'afriksms';
  fallbackEnabled?: boolean;
  fallbackProvider?: 'lafricamobile' | 'afriksms';
  lamActive?: boolean;
  lamAccountId?: string;
  lamPassword?: string;
  lamApiUrl?: string;
  lamDefaultSender?: string;
  lamSenderMapping?: Record<string, string>;
  afriksmsActive?: boolean;
  afriksmsClientId?: string;
  afriksmsApiKey?: string;
  afriksmsBaseUrl?: string;
  afriksmsDefaultSender?: string;
  afriksmsSenderMapping?: Record<string, string>;
}

export interface TestSmsDto {
  phone: string;
  message?: string;
  provider?: 'lafricamobile' | 'afriksms';
}

// ============================================================================
// SERVICE
// ============================================================================

@Injectable({
  providedIn: 'root'
})
export class SmsSettingsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/sms`;

  // ==========================================================================
  // SETTINGS
  // ==========================================================================

  getSettings(): Observable<{ success: boolean; data: SmsSettings }> {
    return this.http.get<{ success: boolean; data: SmsSettings }>(`${this.baseUrl}/settings`);
  }

  updateSettings(dto: UpdateSmsSettingsDto): Observable<{ success: boolean; message: string; updatedKeys: string[] }> {
    return this.http.put<{ success: boolean; message: string; updatedKeys: string[] }>(`${this.baseUrl}/settings`, dto);
  }

  // ==========================================================================
  // TEST & DIAGNOSTICS
  // ==========================================================================

  sendTestSms(dto: TestSmsDto): Observable<{ success: boolean; data: any }> {
    return this.http.post<{ success: boolean; data: any }>(`${this.baseUrl}/test`, dto);
  }

  checkCredits(): Observable<{ success: boolean; data: any }> {
    return this.http.get<{ success: boolean; data: any }>(`${this.baseUrl}/check-credits`);
  }

  // ==========================================================================
  // STATS & LOGS
  // ==========================================================================

  getStats(days: number = 30): Observable<{ success: boolean; data: SmsStats }> {
    return this.http.get<{ success: boolean; data: SmsStats }>(`${this.baseUrl}/stats`, {
      params: { days: days.toString() }
    });
  }

  getLogs(params: {
    page?: number;
    limit?: number;
    status?: string;
    provider?: string;
    phone?: string;
  }): Observable<{
    success: boolean;
    data: SmsLog[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    let httpParams = new HttpParams();

    if (params.page) httpParams = httpParams.set('page', params.page.toString());
    if (params.limit) httpParams = httpParams.set('limit', params.limit.toString());
    if (params.status) httpParams = httpParams.set('status', params.status);
    if (params.provider) httpParams = httpParams.set('provider', params.provider);
    if (params.phone) httpParams = httpParams.set('phone', params.phone);

    return this.http.get<{
      success: boolean;
      data: SmsLog[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`${this.baseUrl}/logs`, { params: httpParams });
  }

  // ==========================================================================
  // SENDERS
  // ==========================================================================

  getSenders(): Observable<{
    success: boolean;
    data: {
      lafricamobile: { default: string; mapping: Record<string, string> };
      afriksms: { default: string; mapping: Record<string, string> };
    };
  }> {
    return this.http.get<{
      success: boolean;
      data: {
        lafricamobile: { default: string; mapping: Record<string, string> };
        afriksms: { default: string; mapping: Record<string, string> };
      };
    }>(`${this.baseUrl}/senders`);
  }

  updateSenders(provider: 'lafricamobile' | 'afriksms', data: {
    defaultSender?: string;
    mapping?: Record<string, string>;
  }): Observable<{ success: boolean; message: string }> {
    return this.http.put<{ success: boolean; message: string }>(
      `${this.baseUrl}/senders/${provider}`,
      data
    );
  }
}
