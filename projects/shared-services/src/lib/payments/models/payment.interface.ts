// projects/shared-services/src/lib/payments/models/payment.interface.ts

// Interfaces pour les entités métier
export interface User {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  phone?: string;
  country?: Country;
}

export interface Country {
  id: number;
  name: string;
  code: string;
}

export interface PaymentMethod {
  id: number;
  name: string;
  type: 'mobile_money' | 'bank_transfer' | 'crypto';
  provider: string;
  is_active: boolean;
  min_amount?: number;
  max_amount?: number;
  fees?: any;
  config?: any;
}

export interface PaymentRequest {
  id: number;
  user_id: number;
  payment_method_id: number;
  amount_requested: number;
  amount_final?: number;
  fees: number;
  status: PaymentStatus;
  failure_reason?: string;
  reference?: string;
  external_ref?: string;
  disburse_token?: string;
  transaction_id?: string;
  recipient_info?: any;
  metadata?: Record<string, any>;
  ip_address?: string;
  requested_at: Date | string;
  processed_at?: Date | string;
  completed_at?: Date | string;
  // Relations
  user?: User;
  payment_method?: PaymentMethod;
}

export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface PaymentStats {
  counts: PaymentCounts;
  amounts: PaymentAmounts;
  trends?: PaymentTrends;
}

export interface PaymentCounts {
  pending: number;
  processing: number;
  completed: number;
  failed: number;
  cancelled: number;
  total: number;
}

export interface PaymentAmounts {
  todayTotal: number;
  todayFormatted: string;
  monthTotal: number;
  monthFormatted: string;
  totalPending?: number;
  totalPendingFormatted?: string;
}

export interface PaymentTrends {
  daily: TrendData[];
  weekly?: TrendData[];
  monthly?: TrendData[];
}

export interface TrendData {
  date: string;
  amount: number;
  count: number;
}

export interface PaymentAnalytics {
  overview: PaymentStats;
  byMethod: Array<{
    method: string;
    count: number;
    amount: number;
    percentage: number;
  }>;
  byCountry?: Array<{
    country: string;
    count: number;
    amount: number;
  }>;
  timeline?: TrendData[];
}

// Types pour les réponses PayDunya
export interface PayDunyaResponse {
  response_code: string;
  response_text: string;
  status?: 'success' | 'pending' | 'failed';
  disburse_token?: string;
  transaction_id?: string;
  [key: string]: any;
}
