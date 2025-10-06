// projects/admin-app/src/app/features/payments/components/payment-check-status/payment-check-status.component.ts
import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Subject, takeUntil, timer, switchMap } from 'rxjs';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatTabsModule } from '@angular/material/tabs';

// Services & Interfaces
import Swal from 'sweetalert2';
import {PaymentRequestDto} from '@services/payments/payment.dto';
import {PaymentsService} from 'shared-services';

interface CheckResult {
  id: number;
  previousStatus: string;
  newStatus: string;
  success: boolean;
  message?: string;
  timestamp: Date;
}

@Component({
  selector: 'app-payment-check-status',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatDividerModule,
    MatFormFieldModule,
    MatInputModule,
    MatCheckboxModule,
    MatExpansionModule,
    MatTabsModule
  ],
  templateUrl: './payment-check-status.component.html',
  styleUrl: './payment-check-status.component.scss'
})
export class PaymentCheckStatusComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  // Signals
  loading = signal(false);
  checking = signal(false);
  autoCheckEnabled = signal(false);
  processingPayments = signal<PaymentRequestDto[]>([]);
  checkResults = signal<CheckResult[]>([]);

  // Stats
  stats = signal({
    totalProcessing: 0,
    checkedToday: 0,
    completedToday: 0,
    failedToday: 0,
    lastCheck: null as Date | null,
    successRate: 0
  });

  // Controls
  paymentIdControl = new FormControl('');
  autoCheckInterval = signal(5); // minutes

  // Progress
  checkProgress = signal(0);
  currentCheckingId = signal<number | null>(null);

  // Table
  displayedColumns: string[] = ['id', 'user', 'amount', 'method', 'status', 'date', 'token', 'actions'];
  dataSource = new MatTableDataSource<PaymentRequestDto>([]);

  // Auto-check subscription
  private autoCheckSubscription?: any;

  constructor(
    private paymentsService: PaymentsService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadProcessingPayments();
    this.loadStats();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.autoCheckSubscription) {
      this.autoCheckSubscription.unsubscribe();
    }
  }

  public loadProcessingPayments(): void {
    this.loading.set(true);

    this.paymentsService.getAllPayments({
      status: 'processing',
      limit: 100
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (response: any) => {
          this.processingPayments.set(response.data);
          this.dataSource.data = response.data;
          this.updateStats();
          this.loading.set(false);
        },
        (error) => {
          console.error('Error loading payments:', error);
          this.loading.set(false);
          Swal.fire({
            icon: 'error',
            title: 'Erreur',
            text: 'Impossible de charger les paiements',
            confirmButtonColor: '#f97316'
          });
        }
      );
  }

  private loadStats(): void {
    const todayResults = this.checkResults().filter(r => {
      const today = new Date();
      const resultDate = new Date(r.timestamp);
      return resultDate.toDateString() === today.toDateString();
    });

    const completed = todayResults.filter(r => r.newStatus === 'completed').length;
    const failed = todayResults.filter(r => r.newStatus === 'failed').length;

    this.stats.set({
      totalProcessing: this.processingPayments().length,
      checkedToday: todayResults.length,
      completedToday: completed,
      failedToday: failed,
      lastCheck: todayResults.length > 0 ? todayResults[0].timestamp : null,
      successRate: todayResults.length > 0 ? (completed / todayResults.length) * 100 : 0
    });
  }

  private updateStats(): void {
    this.loadStats();
  }

  // Check single payment
  async checkSinglePayment(paymentId: number): Promise<void> {
    this.checking.set(true);
    this.currentCheckingId.set(paymentId);

    try {
      const response = await this.paymentsService.checkPaymentStatus(paymentId)
        .pipe(takeUntil(this.destroy$))
        .toPromise();

      const payment = this.processingPayments().find(p => p.id === paymentId);

      if (response && payment) {
        const result: CheckResult = {
          id: paymentId,
          previousStatus: payment.status,
          newStatus: response.status || payment.status,
          success: response.response_code === '00',
          message: response.response_text,
          timestamp: new Date()
        };

        this.checkResults.update(results => [result, ...results]);

        // Update payment status in panel-survey-list
        if (response.status && response.status !== payment.status) {
          payment.status = response.status as any;
          this.dataSource.data = [...this.processingPayments()];
        }

        // Show result
        if (result.success) {
          Swal.fire({
            icon: 'success',
            title: 'Statut mis à jour',
            text: `Paiement #${paymentId}: ${result.newStatus}`,
            confirmButtonColor: '#f97316',
            timer: 2000
          });
        }
      }
    } catch (error: any) {
      console.error('Error checking payment:', error);

      const result: CheckResult = {
        id: paymentId,
        previousStatus: 'processing',
        newStatus: 'processing',
        success: false,
        message: error.message || 'Erreur lors de la vérification',
        timestamp: new Date()
      };

      this.checkResults.update(results => [result, ...results]);

      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: `Impossible de vérifier le paiement #${paymentId}`,
        confirmButtonColor: '#f97316'
      });
    } finally {
      this.checking.set(false);
      this.currentCheckingId.set(null);
      this.updateStats();
    }
  }

  // Check payment by ID input
  checkByIdInput(): void {
    const id = parseInt(this.paymentIdControl.value || '0');
    if (!id) {
      Swal.fire({
        icon: 'warning',
        title: 'ID requis',
        text: 'Veuillez entrer un ID de paiement valide',
        confirmButtonColor: '#f97316'
      });
      return;
    }

    this.checkSinglePayment(id);
  }

  // Check all pending
  async checkAllPending(): Promise<void> {
    const result = await Swal.fire({
      icon: 'question',
      title: 'Vérifier tous les paiements ?',
      html: `Cela va vérifier <b>${this.processingPayments().length}</b> paiements en traitement.<br/>
             Cette opération peut prendre plusieurs minutes.`,
      showCancelButton: true,
      confirmButtonText: 'Vérifier tout',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#f97316'
    });

    if (!result.isConfirmed) return;

    this.checking.set(true);

    try {
      const response = await this.paymentsService.checkAllPending()
        .pipe(takeUntil(this.destroy$))
        .toPromise();

      if (response) {
        Swal.fire({
          icon: 'success',
          title: 'Vérification terminée',
          html: `
            <div style="text-align: left;">
              <p><strong>Paiements vérifiés:</strong> ${response.checked}</p>
              <p><strong>Statuts mis à jour:</strong> ${response.updated}</p>
              ${response.results.filter(r => r.status === 'completed').length > 0 ?
            `<p style="color: #10b981;"><strong>Complétés:</strong> ${response.results.filter(r => r.status === 'completed').length}</p>` : ''}
              ${response.results.filter(r => r.status === 'failed').length > 0 ?
            `<p style="color: #ef4444;"><strong>Échoués:</strong> ${response.results.filter(r => r.status === 'failed').length}</p>` : ''}
            </div>
          `,
          confirmButtonColor: '#f97316'
        });

        // Reload payments
        this.loadProcessingPayments();
      }
    } catch (error) {
      console.error('Error checking all payments:', error);
      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: 'Une erreur est survenue lors de la vérification',
        confirmButtonColor: '#f97316'
      });
    } finally {
      this.checking.set(false);
    }
  }

  // Toggle auto-check
  toggleAutoCheck(): void {
    const enabled = !this.autoCheckEnabled();
    this.autoCheckEnabled.set(enabled);

    if (enabled) {
      this.startAutoCheck();
      Swal.fire({
        icon: 'success',
        title: 'Vérification automatique activée',
        text: `Vérification toutes les ${this.autoCheckInterval()} minutes`,
        confirmButtonColor: '#f97316',
        timer: 2000
      });
    } else {
      this.stopAutoCheck();
      Swal.fire({
        icon: 'info',
        title: 'Vérification automatique désactivée',
        confirmButtonColor: '#f97316',
        timer: 2000
      });
    }
  }

  private startAutoCheck(): void {
    const interval = this.autoCheckInterval() * 60 * 1000; // Convert to milliseconds

    this.autoCheckSubscription = timer(0, interval)
      .pipe(
        switchMap(() => this.paymentsService.checkAllPending()),
        takeUntil(this.destroy$)
      )
      .subscribe(
        (response) => {
          console.log('Auto-check completed:', response);
          this.loadProcessingPayments();
        },
        (error) => {
          console.error('Auto-check error:', error);
        }
      );
  }

  private stopAutoCheck(): void {
    if (this.autoCheckSubscription) {
      this.autoCheckSubscription.unsubscribe();
      this.autoCheckSubscription = null;
    }
  }

  // Clear results history
  clearResults(): void {
    this.checkResults.set([]);
    Swal.fire({
      icon: 'success',
      title: 'Historique effacé',
      confirmButtonColor: '#f97316',
      timer: 1500
    });
  }

  // Navigation
  viewPaymentDetails(payment: PaymentRequestDto): void {
    this.router.navigate(['/payments', payment.id]);
  }

  goToPending(): void {
    this.router.navigate(['/payments/pending']);
  }

  // Helpers
  formatAmount(amount: number): string {
    return this.paymentsService.formatAmount(amount);
  }

  formatDate(date: string | Date): string {
    return this.paymentsService.formatDate(date);
  }

  getStatusBadge(status: string): any {
    return this.paymentsService.getStatusBadge(status as any);
  }

  getProviderBadge(provider: string): any {
    return this.paymentsService.getProviderBadge(provider);
  }

  hasPayDunyaToken(payment: PaymentRequestDto): boolean {
    const metadata = payment.metadata as any;
    return !!(metadata?.paydunya_token || metadata?.disburse_token);
  }

  getPayDunyaToken(payment: PaymentRequestDto): string {
    const metadata = payment.metadata as any;
    return metadata?.paydunya_token || metadata?.disburse_token || 'N/A';
  }
}
