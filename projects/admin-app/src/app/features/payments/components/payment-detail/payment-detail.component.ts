// projects/admin-app/src/app/features/payments/components/payment-detail/payment-detail.component.ts
import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MatTabsModule } from '@angular/material/tabs';
import { MatListModule } from '@angular/material/list';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatDialogModule } from '@angular/material/dialog';
import { MatMenuModule } from '@angular/material/menu';

// Services & Interfaces
import Swal from 'sweetalert2';
import {PaymentRequestDto} from '@services/payments/payment.dto';
import {PaymentsService} from 'shared-services';

@Component({
  selector: 'app-payment-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDividerModule,
    MatTabsModule,
    MatListModule,
    MatExpansionModule,
    MatDialogModule,
    MatMenuModule
  ],
  templateUrl: './payment-detail.component.html',
  styleUrl: './payment-detail.component.scss'
})
export class PaymentDetailComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  // Signals
  loading = signal(true);
  processing = signal(false);
  payment = signal<PaymentRequestDto | null>(null);
  paymentId = signal<number>(0);

  // Timeline events
  timeline = signal<Array<{
    event: string;
    date: Date | string;
    icon: string;
    color: string;
    description?: string;
  }>>([]);

  constructor(
    private paymentsService: PaymentsService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    // Get payment ID from route
    this.route.params
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        const id = parseInt(params['id']);
        if (id) {
          this.paymentId.set(id);
          this.loadPaymentDetails(id);
        } else {
          this.router.navigate(['/payments/all']);
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadPaymentDetails(id: number): void {
    this.loading.set(true);

    this.paymentsService.getPaymentDetails(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (payment) => {
          this.payment.set(payment);
          this.buildTimeline(payment);
          this.loading.set(false);
        },
        (error) => {
          console.error('Error loading payment details:', error);
          this.loading.set(false);

          Swal.fire({
            icon: 'error',
            title: 'Erreur',
            text: 'Impossible de charger les détails du paiement',
            confirmButtonColor: '#f97316'
          }).then(() => {
            this.router.navigate(['/payments/all']);
          });
        }
      );
  }

  private buildTimeline(payment: PaymentRequestDto): void {
    const events = [];

    // Request created
    events.push({
      event: 'Demande créée',
      date: payment.requested_at,
      icon: 'add_circle',
      color: 'primary',
      description: `Montant demandé: ${this.formatAmount(payment.amount_requested)}`
    });

    // Processing started
    if (payment.processed_at) {
      events.push({
        event: 'Traitement démarré',
        date: payment.processed_at,
        icon: 'sync',
        color: 'info',
        description: 'Vérification en cours'
      });
    }

    // Status changes
    if (payment.status === 'completed' && payment.completed_at) {
      events.push({
        event: 'Paiement complété',
        date: payment.completed_at,
        icon: 'check_circle',
        color: 'success',
        description: payment.external_ref ? `Référence: ${payment.external_ref}` : undefined
      });
    } else if (payment.status === 'failed') {
      events.push({
        event: 'Paiement échoué',
        date: payment.completed_at || new Date(),
        icon: 'error',
        color: 'error',
        description: payment.failure_reason || 'Erreur lors du traitement'
      });
    } else if (payment.status === 'cancelled') {
      events.push({
        event: 'Paiement annulé',
        date: payment.completed_at || new Date(),
        icon: 'cancel',
        color: 'warn',
        description: payment.failure_reason || 'Annulé par l\'administrateur'
      });
    }

    this.timeline.set(events);
  }

  // Actions
  async approvePayment(): Promise<void> {
    const payment = this.payment();
    if (!payment || payment.status !== 'pending') return;

    const result = await Swal.fire({
      icon: 'question',
      title: 'Approuver ce paiement ?',
      html: `
        <div style="text-align: left;">
          <p><strong>Utilisateur:</strong> ${payment.user?.firstname} ${payment.user?.lastname}</p>
          <p><strong>Montant:</strong> ${this.formatAmount(payment.amount_requested)}</p>
          <p><strong>Méthode:</strong> ${payment.payment_method?.name}</p>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Approuver',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#10b981'
    });

    if (result.isConfirmed) {
      this.processing.set(true);

      this.paymentsService.approvePayment(payment.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe(
          (updatedPayment) => {
            this.payment.set(updatedPayment);
            this.buildTimeline(updatedPayment);
            this.processing.set(false);

            Swal.fire({
              icon: 'success',
              title: 'Paiement approuvé',
              text: 'Le paiement a été approuvé avec succès',
              confirmButtonColor: '#f97316'
            });
          },
          (error) => {
            this.processing.set(false);
            Swal.fire({
              icon: 'error',
              title: 'Erreur',
              text: error.error?.message || 'Une erreur est survenue',
              confirmButtonColor: '#f97316'
            });
          }
        );
    }
  }

  async rejectPayment(): Promise<void> {
    const payment = this.payment();
    if (!payment || payment.status !== 'pending') return;

    const { value: reason } = await Swal.fire({
      icon: 'warning',
      title: 'Rejeter ce paiement',
      input: 'select',
      inputOptions: {
        'Informations incorrectes': 'Informations incorrectes',
        'Numéro de téléphone invalide': 'Numéro de téléphone invalide',
        'Compte non vérifié': 'Compte non vérifié',
        'Activité suspecte': 'Activité suspecte',
        'Montant incorrect': 'Montant incorrect',
        'Autre': 'Autre raison'
      },
      inputPlaceholder: 'Sélectionnez une raison',
      showCancelButton: true,
      confirmButtonText: 'Rejeter',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#ef4444',
      inputValidator: (value) => {
        if (!value) {
          return 'Vous devez sélectionner une raison';
        }
        return null;
      }
    });

    if (reason) {
      this.processing.set(true);

      this.paymentsService.rejectPayment(payment.id, reason)
        .pipe(takeUntil(this.destroy$))
        .subscribe(
          (updatedPayment) => {
            this.payment.set(updatedPayment);
            this.buildTimeline(updatedPayment);
            this.processing.set(false);

            Swal.fire({
              icon: 'success',
              title: 'Paiement rejeté',
              text: 'Le paiement a été rejeté',
              confirmButtonColor: '#f97316'
            });
          },
          (error) => {
            this.processing.set(false);
            Swal.fire({
              icon: 'error',
              title: 'Erreur',
              text: error.error?.message || 'Une erreur est survenue',
              confirmButtonColor: '#f97316'
            });
          }
        );
    }
  }

  async checkStatus(): Promise<void> {
    const payment = this.payment();
    if (!payment) return;

    this.processing.set(true);

    this.paymentsService.checkPaymentStatus(payment.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (response) => {
          this.processing.set(false);

          Swal.fire({
            icon: 'info',
            title: 'Statut PayDunya',
            html: `
              <div style="text-align: left;">
                <p><strong>Code:</strong> ${response.response_code}</p>
                <p><strong>Statut:</strong> ${response.status || 'N/A'}</p>
                <p><strong>Message:</strong> ${response.response_text}</p>
              </div>
            `,
            confirmButtonColor: '#f97316'
          });

          // Reload payment if status changed
          if (response.status && response.status !== payment.status) {
            this.loadPaymentDetails(payment.id);
          }
        },
        (error) => {
          this.processing.set(false);
          Swal.fire({
            icon: 'error',
            title: 'Erreur',
            text: 'Impossible de vérifier le statut',
            confirmButtonColor: '#f97316'
          });
        }
      );
  }

  copyToClipboard(text: string, label: string): void {
    navigator.clipboard.writeText(text).then(() => {
      Swal.fire({
        icon: 'success',
        title: 'Copié',
        text: `${label} copié dans le presse-papiers`,
        confirmButtonColor: '#f97316',
        timer: 1500
      });
    });
  }

  viewUser(): void {
    const userId = this.payment()?.user?.id;
    if (userId) {
      this.router.navigate(['/users', userId]);
    }
  }

  goBack(): void {
    const status = this.payment()?.status;
    if (status === 'pending') {
      this.router.navigate(['/payments/pending']);
    } else {
      this.router.navigate(['/payments/all']);
    }
  }

  // Helpers
  formatAmount(amount: number): string {
    return this.paymentsService.formatAmount(amount);
  }

  formatDate(date: string | Date): string {
    return this.paymentsService.formatDate(date);
  }

  formatRelativeDate(date: string | Date): string {
    return this.paymentsService.formatRelativeDate(date);
  }

  getStatusBadge(status: string): any {
    return this.paymentsService.getStatusBadge(status as any);
  }

  getProviderBadge(provider: string): any {
    return this.paymentsService.getProviderBadge(provider);
  }

  getDaysSince(date: string | Date): number {
    const requested = new Date(date);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - requested.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  getProcessingTime(): string {
    const payment = this.payment();
    if (!payment || !payment.completed_at) return 'En cours';

    const start = new Date(payment.requested_at);
    const end = new Date(payment.completed_at);
    const hours = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60));

    if (hours < 1) {
      const minutes = Math.floor((end.getTime() - start.getTime()) / (1000 * 60));
      return `${minutes} minutes`;
    } else if (hours < 24) {
      return `${hours} heures`;
    } else {
      const days = Math.floor(hours / 24);
      return `${days} jours`;
    }
  }


// Helper pour obtenir le provider de manière sûre
  getProviderSafe(): string {
    return this.payment()?.payment_method?.provider || 'unknown';
  }

// Helper pour formater les dates de manière sûre
  formatDateSafe(date: string | Date | undefined | null): string {
    if (!date) return 'Non défini';
    return this.formatDate(date);
  }

// Helper method pour vérifier les metadata (déjà ajoutée précédemment)
  hasMetadata(): boolean {
    const metadata = this.payment()?.metadata;
    return !!(metadata && Object.keys(metadata).length > 0);
  }


}
