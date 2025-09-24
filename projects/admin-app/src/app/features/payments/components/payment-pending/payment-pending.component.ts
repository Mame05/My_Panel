// projects/admin-app/src/app/features/payments/components/payment-pending/payment-pending.component.ts
import { Component, OnInit, OnDestroy, signal, computed, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { FormsModule } from '@angular/forms';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { SelectionModel } from '@angular/cdk/collections';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatSnackBarModule } from '@angular/material/snack-bar';

// Services & Interfaces

import Swal from 'sweetalert2';
import { PaymentRequestDto } from "shared-services/lib/payments/payment.dto";
import {PaymentsService} from 'shared-services';

@Component({
  selector: 'app-payment-pending',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatCheckboxModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatMenuModule,
    MatDividerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatSnackBarModule
  ],
  templateUrl: './payment-pending.component.html',
  styleUrl: './payment-pending.component.scss'
})
export class PaymentPendingComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  // ViewChild references
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  // Signals
  loading = signal(true);
  pendingPayments = signal<PaymentRequestDto[]>([]);
  totalPayments = signal(0);
  selectedCount = signal(0);
  totalAmount = signal(0);

  // Table
  displayedColumns: string[] = ['select', 'user', 'amount', 'method', 'date', 'phone', 'actions'];
  dataSource = new MatTableDataSource<PaymentRequestDto>([]);
  selection = new SelectionModel<PaymentRequestDto>(true, []);

  // Pagination
  pageSize = 20;
  pageSizeOptions = [10, 20, 50, 100];

  // Bulk action state
  bulkActionInProgress = false;

  // Stats
  stats = signal({
    totalPending: 0,
    totalAmount: 0,
    averageAmount: 0,
    oldestDate: null as Date | null
  });

  constructor(
    private paymentsService: PaymentsService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadPendingPayments();
    this.setupSelectionListener();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  public loadPendingPayments(page: number = 1): void {
    this.loading.set(true);

    this.paymentsService.getPendingPayments(page, this.pageSize)
      .pipe(takeUntil(this.destroy$))
      .subscribe((response: any) => {
          // Response a la structure { data: [], meta: { page, limit, total, totalPages } }
          this.pendingPayments.set(response.data);
          this.totalPayments.set(response.meta.total);

          this.dataSource.data = response.data;
          this.calculateStats(response.data);
          this.loading.set(false);
        },
        (error) => {
          console.error('Error loading pending payments:', error);
          Swal.fire({
            icon: 'error',
            title: 'Erreur',
            text: 'Impossible de charger les paiements en attente',
            confirmButtonColor: '#f97316'
          });
          this.loading.set(false);
        });
  }

  private calculateStats(payments: PaymentRequestDto[]): void {
    if (payments.length === 0) {
      this.stats.set({
        totalPending: 0,
        totalAmount: 0,
        averageAmount: 0,
        oldestDate: null
      });
      return;
    }

    const totalAmount = payments.reduce((sum, p) => sum + p.amount_requested, 0);
    const dates = payments.map(p => new Date(p.requested_at));
    const oldestDate = new Date(Math.min(...dates.map(d => d.getTime())));

    this.stats.set({
      totalPending: payments.length,
      totalAmount: totalAmount,
      averageAmount: totalAmount / payments.length,
      oldestDate: oldestDate
    });
  }

  private setupSelectionListener(): void {
    this.selection.changed
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.selectedCount.set(this.selection.selected.length);
        this.totalAmount.set(
          this.selection.selected.reduce((sum, p) => sum + p.amount_requested, 0)
        );
      });
  }

  // Selection methods
  isAllSelected(): boolean {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSource.data.length;
    return numSelected === numRows;
  }

  masterToggle(): void {
    if (this.isAllSelected()) {
      this.selection.clear();
    } else {
      this.dataSource.data.forEach(row => this.selection.select(row));
    }
  }

  // Individual actions
  approvePayment(payment: PaymentRequestDto): void {
    Swal.fire({
      title: 'Confirmer l\'approbation',
      html: `
        <div style="text-align: left;">
          <p><strong>Utilisateur:</strong> ${payment.user?.firstname} ${payment.user?.lastname}</p>
          <p><strong>Montant:</strong> ${this.formatAmount(payment.amount_requested)}</p>
          <p><strong>Méthode:</strong> ${payment.payment_method?.name}</p>
          <p><strong>Téléphone:</strong> ${payment.user?.phone || 'Non renseigné'}</p>
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#f97316',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Oui, approuver',
      cancelButtonText: 'Annuler'
    }).then((result) => {
      if (result.isConfirmed) {
        this.loading.set(true);
        this.paymentsService.approvePayment(payment.id)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: () => {
              Swal.fire({
                icon: 'success',
                title: 'Paiement approuvé',
                text: `Le paiement de ${this.formatAmount(payment.amount_requested)} a été approuvé`,
                timer: 2000,
                showConfirmButton: false,
                confirmButtonColor: '#f97316'
              });
              this.loadPendingPayments();
            },
            error: (error) => {
              Swal.fire({
                icon: 'error',
                title: 'Erreur',
                text: 'Impossible d\'approuver le paiement',
                confirmButtonColor: '#f97316'
              });
              this.loading.set(false);
            }
          });
      }
    });
  }

  rejectPayment(payment: PaymentRequestDto): void {
    Swal.fire({
      title: 'Rejeter le paiement',
      html: `
        <div style="text-align: left; margin-bottom: 15px;">
          <p><strong>Utilisateur:</strong> ${payment.user?.firstname} ${payment.user?.lastname}</p>
          <p><strong>Montant:</strong> ${this.formatAmount(payment.amount_requested)}</p>
        </div>
      `,
      input: 'select',
      inputOptions: {
        'Informations incorrectes': 'Informations incorrectes',
        'Numéro de téléphone invalide': 'Numéro de téléphone invalide',
        'Compte non vérifié': 'Compte non vérifié',
        'Activité suspecte': 'Activité suspecte',
        'Montant incorrect': 'Montant incorrect',
        'other': 'Autre raison...'
      },
      inputPlaceholder: 'Sélectionnez une raison',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Rejeter',
      cancelButtonText: 'Annuler',
      inputValidator: (value) => {
        if (!value) {
          return 'Vous devez sélectionner une raison !';
        }
        return null;
      },
      didOpen: () => {
        const input = Swal.getInput() as unknown as HTMLSelectElement;
        if (input) {
          input.addEventListener('change', async () => {
            if (input.value === 'other') {
              const { value: customReason } = await Swal.fire({
                title: 'Raison personnalisée',
                input: 'textarea',
                inputPlaceholder: 'Entrez la raison du rejet...',
                showCancelButton: true,
                confirmButtonColor: '#f97316'
              });
              if (customReason) {
                input.value = customReason;
              }
            }
          });
        }
      }
    }).then((result) => {
      if (result.isConfirmed) {
        const reason = result.value === 'other' ? 'Autre raison' : result.value;

        this.loading.set(true);
        this.paymentsService.rejectPayment(payment.id, reason)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: () => {
              Swal.fire({
                icon: 'success',
                title: 'Paiement rejeté',
                text: 'Le paiement a été rejeté avec succès',
                timer: 2000,
                showConfirmButton: false,
                confirmButtonColor: '#f97316'
              });
              this.loadPendingPayments();
            },
            error: (error) => {
              Swal.fire({
                icon: 'error',
                title: 'Erreur',
                text: 'Impossible de rejeter le paiement',
                confirmButtonColor: '#f97316'
              });
              this.loading.set(false);
            }
          });
      }
    });
  }

  viewDetails(payment: PaymentRequestDto): void {
    this.router.navigate(['/payments', payment.id]);
  }

  // Bulk actions
  bulkApprove(): void {
    if (this.selection.selected.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Aucune sélection',
        text: 'Veuillez sélectionner au moins un paiement',
        confirmButtonColor: '#f97316'
      });
      return;
    }

    Swal.fire({
      title: 'Approbation en masse',
      html: `
        <div style="text-align: left;">
          <p>Vous êtes sur le point d'approuver <strong>${this.selection.selected.length} paiements</strong></p>
          <p>Montant total: <strong>${this.formatAmount(this.totalAmount())}</strong></p>
          <p style="margin-top: 15px; color: #ef4444;">Cette action est irréversible !</p>
        </div>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#f97316',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Oui, approuver tout',
      cancelButtonText: 'Annuler'
    }).then((result) => {
      if (result.isConfirmed) {
        this.processBulkAction('approve');
      }
    });
  }

  bulkReject(): void {
    if (this.selection.selected.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Aucune sélection',
        text: 'Veuillez sélectionner au moins un paiement',
        confirmButtonColor: '#f97316'
      });
      return;
    }

    Swal.fire({
      title: 'Rejet en masse',
      html: `
        <div style="text-align: left;">
          <p>Vous êtes sur le point de rejeter <strong>${this.selection.selected.length} paiements</strong></p>
          <p>Montant total: <strong>${this.formatAmount(this.totalAmount())}</strong></p>
        </div>
      `,
      input: 'textarea',
      inputPlaceholder: 'Entrez la raison du rejet...',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Rejeter tout',
      cancelButtonText: 'Annuler',
      inputValidator: (value) => {
        if (!value) {
          return 'Vous devez entrer une raison !';
        }
        return null;
      }
    }).then((result) => {
      if (result.isConfirmed) {
        this.processBulkAction('reject', result.value);
      }
    });
  }

  private processBulkAction(action: 'approve' | 'reject', reason?: string): void {
    this.bulkActionInProgress = true;
    const ids = this.selection.selected.map(p => p.id);

    this.paymentsService.bulkProcess({ ids, action, reason })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (result) => {
          const message = action === 'approve'
            ? `${result.success.length} paiements approuvés`
            : `${result.success.length} paiements rejetés`;

          if (result.failed.length > 0) {
            Swal.fire({
              icon: 'warning',
              title: 'Traitement partiel',
              html: `
                <p>${message}</p>
                <p style="color: #ef4444;">${result.failed.length} échecs</p>
              `,
              confirmButtonColor: '#f97316'
            });
          } else {
            Swal.fire({
              icon: 'success',
              title: 'Succès',
              text: message,
              timer: 2000,
              showConfirmButton: false,
              confirmButtonColor: '#f97316'
            });
          }

          this.selection.clear();
          this.bulkActionInProgress = false;
          this.loadPendingPayments();
        },
        error: (error) => {
          Swal.fire({
            icon: 'error',
            title: 'Erreur',
            text: 'Erreur lors du traitement en masse',
            confirmButtonColor: '#f97316'
          });
          this.bulkActionInProgress = false;
        }
      });
  }

  checkPayDunyaStatus(): void {
    Swal.fire({
      title: 'Vérification en cours',
      text: 'Vérification des statuts PayDunya pour tous les paiements en attente...',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      }
    });

    this.paymentsService.checkAllPending()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (result) => {
          Swal.fire({
            icon: 'success',
            title: 'Vérification terminée',
            html: `
              <div style="text-align: left;">
                <p><strong>${result.checked}</strong> paiements vérifiés</p>
                <p><strong>${result.updated}</strong> statuts mis à jour</p>
              </div>
            `,
            confirmButtonColor: '#f97316'
          });
          this.loadPendingPayments();
        },
        error: (error) => {
          Swal.fire({
            icon: 'error',
            title: 'Erreur',
            text: 'Erreur lors de la vérification des statuts',
            confirmButtonColor: '#f97316'
          });
        }
      });
  }

  // Page change
  onPageChange(event: any): void {
    this.loadPendingPayments(event.pageIndex + 1);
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

  getDaysSincePending(date: string | Date): number {
    const requested = new Date(date);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - requested.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
}
