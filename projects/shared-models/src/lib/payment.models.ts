// projects/shared-models/src/lib/payment.models.ts
export interface PaymentMethod {
  id: number;
  name: string;
  key: string;
  icon: string;
  isActive: boolean;
  minimumAmount: number;
  fees: number;
  processingTime: string;
}

export interface PaymentRequest {
  id: number;
  userId: number;
  amount: number;
  paymentMethodId: number;
  paymentMethod: PaymentMethod;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  phoneNumber?: string;
  transactionId?: string;
  fees: number;
  netAmount: number;
  requestedAt: string;
  processedAt?: string;
  notes?: string;
}
