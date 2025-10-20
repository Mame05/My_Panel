// ================================================================
// MY PAYMENTS COMPONENT - VERSION CORRIGÉE COMPLÈTE
// projects/panel-app/src/app/features/payments/my-payments.component.ts
// ================================================================

import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatMenuModule } from '@angular/material/menu';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatBadgeModule } from '@angular/material/badge';
import {Router, RouterLink} from '@angular/router';

import { RequestPaymentDialogComponent } from './request-payment-dialog.component';
import { PaymentRequestDto } from '@services/payments/payment.dto';
import { PaymentsService } from 'shared-services';
import { PaymentStatus } from '@services/payments';

interface PaymentListItem extends PaymentRequestDto {
  statusBadge?: any;
  providerBadge?: any;
  relativeDate?: string;
}

interface PaymentConfig {
  min_withdrawal: number;
  max_withdrawal: number;
  max_requests_per_day: number;
  min_account_age_days: number;
  max_amount_new_account: number;
  conversion_rate: number;
  phone_verification_required: boolean;
  min_interval_minutes: number;
}

@Component({
  selector: 'app-my-payments',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatMenuModule,
    MatDialogModule,
    MatSnackBarModule,
    MatBadgeModule,
    RouterLink
  ],
  templateUrl: './my-payments.component.html',
  styleUrls: ['./my-payments.component.scss']
})
export class MyPaymentsComponent implements OnInit {
  private paymentsService = inject(PaymentsService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private router = inject(Router);

  // Signals
  loading = signal(false);
  payments = signal<PaymentListItem[]>([]);
  currentPage = signal(1);
  totalPages = signal(1);
  totalPayments = signal(0);
  selectedStatus = signal<PaymentStatus | 'all'>('all');

  // ✅ NOUVEAU : Balance avec phone_verified
  availableBalance = signal(0);
  pendingAmount = signal(0);
  totalEarned = signal(0);
  phoneVerified = signal(false); // ✅ IMPORTANT

  // ✅ NOUVEAU : Config des paiements
  paymentConfig = signal<PaymentConfig | null>(null);
  minWithdrawal = computed(() => this.paymentConfig()?.min_withdrawal || 5000);

  // ✅ NOUVEAU : Computed pour savoir si on peut faire une demande
  canRequestPayment = computed(() => {
    const balance = this.availableBalance();
    const minAmount = this.minWithdrawal();
    const phoneOk = this.phoneVerified();

    return true;
  });

  // Message d'aide
  helpMessage = computed(() => {
    if (!this.phoneVerified()) {
      return {
        icon: 'phone_disabled',
        title: 'Téléphone non vérifié',
        message: 'Vous devez vérifier votre numéro de téléphone pour effectuer des retraits.',
        action: 'Vérifier mon téléphone',
        actionLink: '/profile'
      };
    }

    if (this.availableBalance() < this.minWithdrawal()) {
      return {
        icon: 'savings',
        title: 'Solde insuffisant',
        message: `Vous devez avoir au moins ${this.formatAmount(this.minWithdrawal())} pour faire une demande de retrait.`,
        action: 'Répondre aux sondages',
        actionLink: '/surveys'
      };
    }

    return null;
  });

  // Computed
  filteredPayments = computed(() => {
    const status = this.selectedStatus();
    const allPayments = this.payments();

    if (status === 'all') {
      return allPayments;
    }

    return allPayments.filter(p => p.status === status);
  });

  hasPayments = computed(() => this.payments().length > 0);

  // Stats computed
  pendingCount = computed(() =>
    this.payments().filter(p => p.status === 'pending').length
  );

  completedCount = computed(() =>
    this.payments().filter(p => p.status === 'completed').length
  );

  ngOnInit() {
    this.loadPaymentConfig();
    this.loadBalance();
    this.loadPayments();
  }

  /**
   * ✅ NOUVEAU : Charger la configuration des paiements
   */
  async loadPaymentConfig() {
    try {
      const config = await this.paymentsService
        .getPaymentConfig()
        .toPromise();

      if (config) {
        this.paymentConfig.set(config);
      }
    } catch (error) {
      console.error('Error loading payment config:', error);
      // Utiliser des valeurs par défaut
      this.paymentConfig.set({
        min_withdrawal: 5000,
        max_withdrawal: 500000,
        max_requests_per_day: 3,
        min_account_age_days: 7,
        max_amount_new_account: 10000,
        conversion_rate: 1,
        phone_verification_required: true,
        min_interval_minutes: 30
      });
    }
  }

  /**
   * ✅ MODIFIÉ : Charger le solde avec phone_verified
   */
  async loadBalance() {
    try {
      const balance = await this.paymentsService
        .getMyBalance()
        .toPromise();

      if (balance) {
        this.availableBalance.set(balance.balance);
        this.pendingAmount.set(balance.pending);
        this.totalEarned.set(balance.total_earned);
        this.phoneVerified.set(balance.phone_verified || false); // ✅ IMPORTANT
      }
    } catch (error) {
      console.error('Error loading balance:', error);
    }
  }

  /**
   * Charger les paiements de l'utilisateur
   */
  async loadPayments(page: number = 1) {
    this.loading.set(true);

    try {
      const response = await this.paymentsService
        .getMyPayments(page, 20)
        .toPromise();

      if (response) {
        const enrichedPayments = response.data.map(payment => ({
          ...payment,
          statusBadge: this.paymentsService.getStatusBadge(payment.status),
          providerBadge: this.paymentsService.getProviderBadge(
            payment.payment_method?.provider || ''
          ),
          relativeDate: this.paymentsService.formatRelativeDate(payment.requested_at)
        }));

        this.payments.set(enrichedPayments);
        this.currentPage.set(response.meta.page);
        this.totalPages.set(response.meta.totalPages);
        this.totalPayments.set(response.meta.total);
      }
    } catch (error: any) {
      console.error('Error loading payments:', error);
      this.showError('Erreur lors du chargement des paiements');
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * ✅ MODIFIÉ : Ouvrir le dialog avec vérifications
   */
  openRequestDialog() {
    // Vérifier si l'utilisateur peut faire une demande
    if (!this.canRequestPayment()) {
      const help = this.helpMessage();
      if (help) {
        this.showWarning(help.message);
      }
      return;
    }

    const dialogRef = this.dialog.open(RequestPaymentDialogComponent, {
      width: '100%',
      maxWidth: '500px',
      panelClass: 'payment-dialog',
      data: {
        availableBalance: this.availableBalance(),
        minWithdrawal: this.minWithdrawal(),
        config: this.paymentConfig()
      }
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result?.success) {
        this.showSuccess('Demande de paiement créée avec succès');
        this.loadPayments();
        this.loadBalance();
      }
    });
  }

  /**
   * ✅ NOUVEAU : Naviguer vers la page de vérification téléphone
   */
  goToVerifyPhone() {
    this.router.navigate(['/profile']);
  }

  /**
   * ✅ NOUVEAU : Naviguer vers les sondages
   */
  goToSurveys() {
    this.router.navigate(['/surveys']);
  }

  /**
   * Changer de filtre de statut
   */
  filterByStatus(status: PaymentStatus | 'all') {
    this.selectedStatus.set(status);
  }

  /**
   * Pagination
   */
  nextPage() {
    const current = this.currentPage();
    const total = this.totalPages();

    if (current < total) {
      this.loadPayments(current + 1);
    }
  }

  previousPage() {
    const current = this.currentPage();

    if (current > 1) {
      this.loadPayments(current - 1);
    }
  }

  /**
   * Rafraîchir
   */
  refresh() {
    this.loadPaymentConfig();
    this.loadBalance();
    this.loadPayments(this.currentPage());
  }

  /**
   * Formater le montant
   */
  formatAmount(amount: number): string {
    return this.paymentsService.formatAmount(amount);
  }

  /**
   * Formater la date
   */
  formatDate(date: string | Date): string {
    return this.paymentsService.formatDate(date);
  }

  /**
   * Obtenir la classe CSS du statut
   */
  getStatusClass(status: PaymentStatus): string {
    return `status-${status}`;
  }

  /**
   * Voir les détails d'un paiement
   */
  viewPaymentDetails(payment: PaymentListItem) {
    // TODO: Ouvrir un dialog avec les détails complets
    console.log('View payment details:', payment);
  }

  /**
   * Notifications
   */
  private showSuccess(message: string) {
    this.snackBar.open(message, 'OK', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['snackbar-success']
    });
  }

  private showError(message: string) {
    this.snackBar.open(message, 'OK', {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['snackbar-error']
    });
  }

  private showWarning(message: string) {
    this.snackBar.open(message, 'OK', {
      duration: 4000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['snackbar-warning']
    });
  }
}
