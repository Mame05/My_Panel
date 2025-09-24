// projects/shared-services/src/lib/payments/payment.dto.ts

export interface UserDto {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  phone?: string;
  country?: {
    id: number;
    name: string;
    code: string;
  };
}

export interface PaymentMethodDto {
  id: number;
  name: string;
  type: string;
  provider: string;
  is_active: boolean;
}

export interface PaymentRequestDto {
  id: number;
  user: UserDto;
  payment_method: PaymentMethodDto;
  amount_requested: number;
  amount_final?: number;
  fees: number;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  failure_reason?: string;
  reference?: string;
  external_ref?: string;
  disburse_token?: string;
  transaction_id?: string;
  requested_at: string;
  processed_at?: string;
  completed_at?: string;
  metadata?: Record<string, any>;
}

export interface DashboardStatsDto {
  counts: {
    pending: number;
    processing: number;
    completed: number;
    failed: number;
    cancelled: number;
    total: number;
  };
  amounts: {
    todayTotal: number;
    todayFormatted: string;
    monthTotal: number;
    monthFormatted: string;
  };
  trends?: {
    daily: Array<{ date: string; amount: number; count: number }>;
  };
}

// ✅ CORRECTION: Structure correcte pour PaginatedResponse
export interface PaginatedResponse<T> {
  data: T[];  // Les données
  meta: {     // Les métadonnées de pagination
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Alternative si votre backend utilise cette structure
export interface PaginatedResponseAlt<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface BulkProcessDto {
  ids: number[];
  action: 'approve' | 'reject';
  reason?: string;
}

export interface BulkProcessResultDto {
  success: number[];
  failed: Array<{
    id: number;
    error: string;
  }>;
}
