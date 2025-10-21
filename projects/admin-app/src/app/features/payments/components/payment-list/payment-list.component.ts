// projects/admin-app/src/app/features/payments/components/payment-panel-survey-list/payment-panel-survey-list.component.ts
import { Component, OnInit, OnDestroy, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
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
import { MatExpansionModule } from '@angular/material/expansion';

// Services & Interfaces

import Swal from 'sweetalert2';
import {PaymentRequestDto} from '@services/payments/payment.dto';
import {PaymentsService} from 'shared-services';

interface FilterState {
  status: string;
  payment_method_id: number | null;
  date_from: string | null;
  date_to: string | null;
  search: string;
}

@Component({
  selector: 'app-payment-panel-survey-list',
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
    MatPaginatorModule,
    MatSortModule,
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
    MatExpansionModule
  ],
  templateUrl: './payment-list.component.html',
  styleUrl: './payment-list.component.scss'
})
export class PaymentListComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  // ViewChild references
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  // Signals
  loading = signal(true);
  payments = signal<PaymentRequestDto[]>([]);
  totalPayments = signal(0);

  // Filters
  searchControl = new FormControl('');
  statusFilter = new FormControl('all');
  dateFromControl = new FormControl<Date | null>(null);
  dateToControl = new FormControl<Date | null>(null);
  paymentMethodFilter = new FormControl<number | null>(null);

  // Filter state
  filterState = signal<FilterState>({
    status: 'all',
    payment_method_id: null,
    date_from: null,
    date_to: null,
    search: ''
  });

  activeFiltersCount = signal(0);

  // Table
  displayedColumns: string[] = ['user', 'amount', 'method', 'status', 'requestDate', 'processDate', 'actions'];
  dataSource = new MatTableDataSource<PaymentRequestDto>([]);

  // Pagination
  currentPage = 1;
  pageSize = 20;
  pageSizeOptions = [10, 20, 50, 100];

  // Stats
  stats = signal({
    total: 0,
    totalAmount: 0,
    byStatus: {
      pending: 0,
      processing: 0,
      completed: 0,
      failed: 0,
      cancelled: 0
    }
  });

  // Status options
  statusOptions = [
    { value: 'all', label: 'Tous', color: null },
    { value: 'pending', label: 'En attente', color: '#f59e0b' },
    { value: 'processing', label: 'En cours', color: '#3b82f6' },
    { value: 'completed', label: 'Complété', color: '#10b981' },
    { value: 'failed', label: 'Échoué', color: '#ef4444' },
    { value: 'cancelled', label: 'Annulé', color: '#6b7280' }
  ];

  // Payment methods (à charger depuis l'API)
  paymentMethods = signal<any[]>([]);

  constructor(
    private paymentsService: PaymentsService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadPayments();
    this.setupFilterListeners();
    this.loadPaymentMethods();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  ngAfterViewInit() {
    this.dataSource.sort = this.sort;
  }

  private setupFilterListeners(): void {
    // Search filter
    this.searchControl.valueChanges
      .pipe(
        takeUntil(this.destroy$),
        debounceTime(500),
        distinctUntilChanged()
      )
      .subscribe(search => {
        this.updateFilter({ search: search || '' });
      });

    // Status filter
    this.statusFilter.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(status => {
        this.updateFilter({ status: status || 'all' });
      });

    // Date filters
    this.dateFromControl.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(date => {
        this.updateFilter({ date_from: date ? date.toISOString() : null });
      });

    this.dateToControl.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(date => {
        this.updateFilter({ date_to: date ? date.toISOString() : null });
      });

    // Payment method filter
    this.paymentMethodFilter.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(methodId => {
        this.updateFilter({ payment_method_id: methodId });
      });
  }

  private updateFilter(partialFilter: Partial<FilterState>): void {
    const newFilter = { ...this.filterState(), ...partialFilter };
    this.filterState.set(newFilter);
    this.calculateActiveFilters();
    this.currentPage = 1; // Reset to first page
    this.loadPayments();
  }

  private calculateActiveFilters(): void {
    const filters = this.filterState();
    let count = 0;

    if (filters.status && filters.status !== 'all') count++;
    if (filters.payment_method_id) count++;
    if (filters.date_from) count++;
    if (filters.date_to) count++;
    if (filters.search) count++;

    this.activeFiltersCount.set(count);
  }

  private loadPayments(): void {
    this.loading.set(true);

    const filters = this.filterState();
    const params: any = {
      page: this.currentPage,
      limit: this.pageSize
    };

    // Add active filters
    if (filters.status && filters.status !== 'all') {
      params.status = filters.status;
    }
    if (filters.payment_method_id) {
      params.payment_method_id = filters.payment_method_id;
    }
    if (filters.date_from) {
      params.date_from = filters.date_from;
    }
    if (filters.date_to) {
      params.date_to = filters.date_to;
    }
    if (filters.search) {
      params.search = filters.search;
    }

    this.paymentsService.getAllPayments(params)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (response: any) => {
          this.payments.set(response.data);
          this.totalPayments.set(response.meta.total);
          this.dataSource.data = response.data;
          this.calculateStats(response.data);
          this.loading.set(false);
        },
        (error) => {
          console.error('Error loading payments:', error);
          Swal.fire({
            icon: 'error',
            title: 'Erreur',
            text: 'Impossible de charger les paiements',
            confirmButtonColor: '#f97316'
          });
          this.loading.set(false);
        }
      );
  }

  private loadPaymentMethods(): void {
    // TODO: Charger depuis l'API
    // this.paymentsService.getAvailablePaymentMethods()
    //   .subscribe(methods => this.paymentMethods.set(methods));

    // Mock data for now
    this.paymentMethods.set([
      { id: 1, name: 'Orange Money', provider: 'orange_money' },
      { id: 2, name: 'Wave', provider: 'wave' },
      { id: 3, name: 'MTN Money', provider: 'mtn_money' },
      { id: 4, name: 'PayDunya', provider: 'paydunya' }
    ]);
  }

  private calculateStats(payments: PaymentRequestDto[]): void {
    const stats = {
      total: payments.length,
      totalAmount: 0,
      byStatus: {
        pending: 0,
        processing: 0,
        completed: 0,
        failed: 0,
        cancelled: 0
      }
    };

    payments.forEach(payment => {
      stats.totalAmount += payment.amount_requested;

      if (payment.status in stats.byStatus) {
        stats.byStatus[payment.status as keyof typeof stats.byStatus]++;
      }
    });

    this.stats.set(stats);
  }

  clearFilters(): void {
    this.searchControl.setValue('', { emitEvent: false });
    this.statusFilter.setValue('all', { emitEvent: false });
    this.dateFromControl.setValue(null, { emitEvent: false });
    this.dateToControl.setValue(null, { emitEvent: false });
    this.paymentMethodFilter.setValue(null, { emitEvent: false });

    this.filterState.set({
      status: 'all',
      payment_method_id: null,
      date_from: null,
      date_to: null,
      search: ''
    });

    this.activeFiltersCount.set(0);
    this.loadPayments();
  }

  exportData(): void {
    Swal.fire({
      title: 'Export des données',
      text: 'Choisissez le format d\'export',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Excel',
      cancelButtonText: 'CSV',
      showDenyButton: true,
      denyButtonText: 'Annuler',
      confirmButtonColor: '#f97316',
      cancelButtonColor: '#10b981'
    }).then((result) => {
      if (result.isConfirmed) {
        this.exportToExcel();
      } else if (result.dismiss === Swal.DismissReason.cancel) {
        this.exportToCSV();
      }
    });
  }

  private exportToExcel(): void {
    // TODO: Implémenter l'export Excel
    Swal.fire({
      icon: 'info',
      title: 'Export Excel',
      text: 'Fonctionnalité en cours de développement',
      confirmButtonColor: '#f97316'
    });
  }

  private exportToCSV(): void {
    // TODO: Implémenter l'export CSV
    Swal.fire({
      icon: 'info',
      title: 'Export CSV',
      text: 'Fonctionnalité en cours de développement',
      confirmButtonColor: '#f97316'
    });
  }

  // Actions
  viewDetails(payment: PaymentRequestDto): void {
    this.router.navigate(['/payments', payment.id]);
  }

  approvePayment(payment: PaymentRequestDto): void {
    if (payment.status !== 'pending') {
      Swal.fire({
        icon: 'warning',
        title: 'Action impossible',
        text: 'Seuls les paiements en attente peuvent être approuvés',
        confirmButtonColor: '#f97316'
      });
      return;
    }

    Swal.fire({
      title: 'Confirmer l\'approbation',
      text: `Approuver le paiement de ${this.formatAmount(payment.amount_requested)} ?`,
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
          .subscribe(
            () => {
              Swal.fire({
                icon: 'success',
                title: 'Succès',
                text: 'Paiement approuvé avec succès',
                timer: 2000,
                showConfirmButton: false
              });
              this.loadPayments();
            },
            (error) => {
              Swal.fire({
                icon: 'error',
                title: 'Erreur',
                text: 'Erreur lors de l\'approbation',
                confirmButtonColor: '#f97316'
              });
              this.loading.set(false);
            }
          );
      }
    });
  }

  rejectPayment(payment: PaymentRequestDto): void {
    if (payment.status !== 'pending') {
      Swal.fire({
        icon: 'warning',
        title: 'Action impossible',
        text: 'Seuls les paiements en attente peuvent être rejetés',
        confirmButtonColor: '#f97316'
      });
      return;
    }

    Swal.fire({
      title: 'Rejeter le paiement',
      input: 'textarea',
      inputLabel: 'Raison du rejet',
      inputPlaceholder: 'Entrez la raison...',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Rejeter',
      cancelButtonText: 'Annuler',
      inputValidator: (value) => {
        if (!value) {
          return 'La raison est obligatoire!';
        }
        return null;
      }
    }).then((result) => {
      if (result.isConfirmed) {
        this.loading.set(true);
        this.paymentsService.rejectPayment(payment.id, result.value)
          .pipe(takeUntil(this.destroy$))
          .subscribe(
            () => {
              Swal.fire({
                icon: 'success',
                title: 'Succès',
                text: 'Paiement rejeté',
                timer: 2000,
                showConfirmButton: false
              });
              this.loadPayments();
            },
            (error) => {
              Swal.fire({
                icon: 'error',
                title: 'Erreur',
                text: 'Erreur lors du rejet',
                confirmButtonColor: '#f97316'
              });
              this.loading.set(false);
            }
          );
      }
    });
  }

  // Page change
  onPageChange(event: any): void {
    this.currentPage = event.pageIndex + 1;
    this.pageSize = event.pageSize;
    this.loadPayments();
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
}
