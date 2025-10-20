// projects/shared-services/src/lib/payments/payments.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '@env/admin';

// Import des interfaces depuis payment.interface.ts
import {
  PaymentRequest,
  PaymentStats,
  PaymentStatus,
  PaymentMethod,
  User,
  PaymentAnalytics,
  PayDunyaResponse
} from './models/payment.interface';

// Import des DTOs depuis payment.dto.ts
import {
  PaymentRequestDto,
  DashboardStatsDto,
  PaginatedResponse,
  BulkProcessDto,
  BulkProcessResultDto
} from './payment.dto';

@Injectable({
  providedIn: 'root'
})
export class PaymentsService {
  private readonly apiUrl = `${environment.apiUrl}`;

  constructor(private http: HttpClient) {}

  // ================================================================
  // ENDPOINTS UTILISATEUR (côté panéliste)
  // ================================================================

  /**
   * Créer une demande de paiement (POST /payments/request)
   */
  requestPayment(amount: number, payment_method_id: number): Observable<PaymentRequestDto> {
    return this.http.post<PaymentRequestDto>(`${this.apiUrl}/payments/request`, {
      amount,
      payment_method_id
    });
  }

  /**
   * Récupérer mes paiements (GET /payments/my-payments)
   */
  getMyPayments(page: number = 1, limit: number = 20): Observable<PaginatedResponse<PaymentRequestDto>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());
    return this.http.get<PaginatedResponse<PaymentRequestDto>>(`${this.apiUrl}/payments/my-payments`, { params });
  }

  /**
   * Récupérer le solde disponible de l'utilisateur
   */
  getMyBalance(): Observable<{
    balance: number;
    pending: number;
    total_earned: number;
    phone_verified: boolean;  // ✅ AJOUTÉ
  }> {
    return this.http.get<{
      balance: number;
      pending: number;
      total_earned: number;
      phone_verified: boolean;  // ✅ AJOUTÉ
    }>(
      `${this.apiUrl}/payments/my-balance`
    );
  }

  /**
   * Récupérer les méthodes de paiement disponibles
   */
  getAvailablePaymentMethods(): Observable<PaymentMethod[]> {
    return this.http.get<PaymentMethod[]>(`${this.apiUrl}/payments/methods`);
  }

  /**
   * Récupérer la configuration des paiements
   */
  getPaymentConfig(): Observable<{
    min_withdrawal: number;
    max_withdrawal: number;
    max_requests_per_day: number;
    min_account_age_days: number;
    max_amount_new_account: number;
    conversion_rate: number;
    phone_verification_required: boolean;
    min_interval_minutes: number;
  }> {
    return this.http.get<any>(`${this.apiUrl}/payments/config`);
  }

  // ================================================================
  // ENDPOINTS ADMIN
  // ================================================================

  /**
   * Dashboard stats (GET /admin/payments/dashboard)
   */
  getDashboardStats(): Observable<DashboardStatsDto> {
    return this.http.get<DashboardStatsDto>(`${this.apiUrl}/admin/payments/dashboard`);
  }

  /**
   * Analytics détaillées (GET /admin/payments/analytics)
   */
  getPaymentAnalytics(period?: 'day' | 'week' | 'month' | 'year'): Observable<PaymentAnalytics> {
    const params = period ? new HttpParams().set('period', period) : undefined;
    return this.http.get<PaymentAnalytics>(`${this.apiUrl}/admin/payments/analytics`, { params });
  }

  /**
   * Récupérer les paiements en attente (GET /admin/payments/pending)
   */
  getPendingPayments(page: number = 1, limit: number = 20): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    return this.http.get<any>(`${this.apiUrl}/admin/payments/pending`, { params });
  }

  /**
   * Liste de tous les paiements avec filtres (GET /admin/payments)
   */
  getAllPayments(filters?: {
    page?: number;
    limit?: number;
    status?: PaymentStatus;
    user_id?: number;
    payment_method_id?: number;
    date_from?: string;
    date_to?: string;
    search?: string;
  }): Observable<PaginatedResponse<PaymentRequestDto>> {
    let params = new HttpParams();

    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params = params.set(key, value.toString());
        }
      });
    }

    return this.http.get<PaginatedResponse<PaymentRequestDto>>(
      `${this.apiUrl}/admin/payments`,
      { params }
    );
  }

  /**
   * Détail d'un paiement (GET /admin/payments/:id)
   */
  getPaymentDetails(id: number): Observable<PaymentRequestDto> {
    return this.http.get<PaymentRequestDto>(`${this.apiUrl}/admin/payments/${id}`);
  }

  /**
   * Approuver un paiement (POST /admin/payments/:id/approve)
   */
  approvePayment(id: number): Observable<PaymentRequestDto> {
    return this.http.post<PaymentRequestDto>(`${this.apiUrl}/admin/payments/${id}/approve`, {});
  }

  /**
   * Rejeter un paiement (POST /admin/payments/:id/reject)
   */
  rejectPayment(id: number, reason: string): Observable<PaymentRequestDto> {
    return this.http.post<PaymentRequestDto>(`${this.apiUrl}/admin/payments/${id}/reject`, { reason });
  }

  /**
   * Marquer comme traité (POST /admin/payments/:id/process)
   */
  processPayment(id: number, data?: {
    external_ref?: string;
    transaction_id?: string;
    metadata?: any;
  }): Observable<PaymentRequestDto> {
    return this.http.post<PaymentRequestDto>(`${this.apiUrl}/admin/payments/${id}/process`, data || {});
  }

  /**
   * Annuler un paiement (POST /admin/payments/:id/cancel)
   */
  cancelPayment(id: number, reason?: string): Observable<PaymentRequestDto> {
    return this.http.post<PaymentRequestDto>(`${this.apiUrl}/admin/payments/${id}/cancel`, { reason });
  }

  /**
   * Traitement en masse (POST /admin/payments/bulk-process)
   */
  bulkProcess(dto: BulkProcessDto): Observable<BulkProcessResultDto> {
    return this.http.post<BulkProcessResultDto>(`${this.apiUrl}/admin/payments/bulk-process`, dto);
  }

  /**
   * Vérifier le statut PayDunya (POST /admin/payments/check-status/:id)
   */
  checkPaymentStatus(id: number): Observable<PayDunyaResponse> {
    return this.http.post<PayDunyaResponse>(`${this.apiUrl}/admin/payments/check-status/${id}`, {});
  }

  /**
   * Vérifier tous les paiements en attente (POST /admin/payments/check-all-pending)
   */
  checkAllPending(): Observable<{
    checked: number;
    updated: number;
    results: Array<{ id: number; status?: string; error?: string }>;
  }> {
    return this.http.post<{
      checked: number;
      updated: number;
      results: Array<{ id: number; status?: string; error?: string }>;
    }>(`${this.apiUrl}/admin/payments/check-all-pending`, {});
  }

  /**
   * Export des paiements (GET /admin/payments/export)
   */
  exportPayments(format: 'csv' | 'excel', filters?: {
    status?: PaymentStatus;
    date_from?: string;
    date_to?: string;
  }): Observable<Blob> {
    let params = new HttpParams().set('format', format);

    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value) {
          params = params.set(key, value.toString());
        }
      });
    }

    return this.http.get(`${this.apiUrl}/admin/payments/export`, {
      params,
      responseType: 'blob'
    });
  }

  // ================================================================
  // HELPER METHODS
  // ================================================================

  /**
   * Formater le statut avec couleur et icône Material Icons
   */
  getStatusBadge(status: PaymentStatus): {
    label: string;
    color: string;
    icon: string;
    class: string;
    bgColor: string;
  } {
    const badges: Record<PaymentStatus, any> = {
      pending: {
        label: 'En attente',
        color: '#f59e0b',
        bgColor: 'bg-amber-100',
        icon: 'schedule',
        class: 'status-pending'
      },
      processing: {
        label: 'En cours',
        color: '#3b82f6',
        bgColor: 'bg-blue-100',
        icon: 'sync',
        class: 'status-processing'
      },
      completed: {
        label: 'Complété',
        color: '#10b981',
        bgColor: 'bg-green-100',
        icon: 'check_circle',
        class: 'status-completed'
      },
      failed: {
        label: 'Échoué',
        color: '#ef4444',
        bgColor: 'bg-red-100',
        icon: 'error',
        class: 'status-failed'
      },
      cancelled: {
        label: 'Annulé',
        color: '#6b7280',
        bgColor: 'bg-gray-100',
        icon: 'cancel',
        class: 'status-cancelled'
      }
    };
    return badges[status] || badges.pending;
  }

  /**
   * Formater le provider de paiement avec couleur
   */
  getProviderBadge(provider: string): {
    label: string;
    color: string;
    bgColor: string;
    icon?: string;
  } {
    const providers: Record<string, any> = {
      'orange_money': {
        label: 'Orange Money',
        color: '#ff6600',
        bgColor: 'bg-orange-100',
        icon: 'phone_android'
      },
      'wave': {
        label: 'Wave',
        color: '#0066ff',
        bgColor: 'bg-blue-100',
        icon: 'waves'
      },
      'mtn_money': {
        label: 'MTN Money',
        color: '#ffcc00',
        bgColor: 'bg-yellow-100',
        icon: 'phone_android'
      },
      'paydunya': {
        label: 'PayDunya',
        color: '#28a745',
        bgColor: 'bg-green-100',
        icon: 'payment'
      },
      'moov_money': {
        label: 'Moov Money',
        color: '#006bb3',
        bgColor: 'bg-blue-100',
        icon: 'phone_android'
      },
      'free_money': {
        label: 'Free Money',
        color: '#e60000',
        bgColor: 'bg-red-100',
        icon: 'phone_android'
      },
      'bank_transfer': {
        label: 'Virement Bancaire',
        color: '#4a5568',
        bgColor: 'bg-gray-100',
        icon: 'account_balance'
      }
    };

    return providers[provider] || {
      label: provider,
      color: '#718096',
      bgColor: 'bg-gray-100',
      icon: 'payment'
    };
  }

  /**
   * Formater le montant en FCFA
   */
  formatAmount(amount: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XOF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  }

  /**
   * Formater la date
   */
  formatDate(date?: string | Date): string {
    if (!date) return 'Non traité';

    try {
      const dateObj = typeof date === 'string' ? new Date(date) : date;
      return dateObj.toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Date invalide';
    }
  }

  /**
   * Formater la date relative (il y a X temps)
   */
  formatRelativeDate(date: string | Date): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const now = new Date();
    const diffMs = now.getTime() - dateObj.getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 30) {
      return this.formatDate(date);
    } else if (diffDays > 0) {
      return `il y a ${diffDays} jour${diffDays > 1 ? 's' : ''}`;
    } else if (diffHours > 0) {
      return `il y a ${diffHours} heure${diffHours > 1 ? 's' : ''}`;
    } else if (diffMins > 0) {
      return `il y a ${diffMins} minute${diffMins > 1 ? 's' : ''}`;
    } else {
      return 'à l\'instant';
    }
  }

  /**
   * Calculer les frais de transaction
   */
  calculateFees(amount: number, provider: string): number {
    // Logique de calcul des frais selon le provider
    const feeRates: Record<string, { rate: number; min: number; max: number }> = {
      'orange_money': { rate: 0.02, min: 50, max: 5000 },
      'wave': { rate: 0.01, min: 0, max: 3000 },
      'mtn_money': { rate: 0.015, min: 50, max: 4000 },
      'paydunya': { rate: 0.025, min: 100, max: 10000 },
      'moov_money': { rate: 0.02, min: 50, max: 5000 },
      'free_money': { rate: 0.02, min: 50, max: 5000 },
      'bank_transfer': { rate: 0.005, min: 1000, max: 25000 }
    };

    const feeConfig = feeRates[provider] || { rate: 0.02, min: 100, max: 10000 };
    const calculatedFee = amount * feeConfig.rate;

    return Math.min(Math.max(calculatedFee, feeConfig.min), feeConfig.max);
  }

  /**
   * Vérifier si un montant est valide pour un provider
   */
  isAmountValid(amount: number, method: PaymentMethod): boolean {
    if (method.min_amount && amount < method.min_amount) return false;
    if (method.max_amount && amount > method.max_amount) return false;
    return true;
  }

  /**
   * Obtenir le message d'erreur pour un montant invalide
   */
  getAmountErrorMessage(amount: number, method: PaymentMethod): string | null {
    if (method.min_amount && amount < method.min_amount) {
      return `Le montant minimum est ${this.formatAmount(method.min_amount)}`;
    }
    if (method.max_amount && amount > method.max_amount) {
      return `Le montant maximum est ${this.formatAmount(method.max_amount)}`;
    }
    return null;
  }







}
