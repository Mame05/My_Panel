// projects/admin-app/src/app/features/payments/components/payment-bulk/payment-bulk.component.ts
import { Component, OnInit, OnDestroy, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { SelectionModel } from '@angular/cdk/collections';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatStepperModule } from '@angular/material/stepper';
import { MatRadioModule } from '@angular/material/radio';
import { MatExpansionModule } from '@angular/material/expansion';

// Services & Interfaces
import Swal from 'sweetalert2';
import {PaymentRequestDto} from '@services/payments/payment.dto';
import {PaymentsService} from 'shared-services';
import {PaymentStatus} from '@services/payments';

interface BulkOperation {
  type: 'approve' | 'reject';
  selectedIds: number[];
  reason?: string;
  totalAmount: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  results?: {
    success: number[];
    failed: Array<{ id: number; error: string }>;
  };
}

@Component({
  selector: 'app-payment-bulk',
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
    MatCheckboxModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatMenuModule,
    MatDividerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatStepperModule,
    MatRadioModule,
    MatExpansionModule
  ],
  templateUrl: './payment-bulk.component.html',
  styleUrl: './payment-bulk.component.scss'
})
export class PaymentBulkComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  // ViewChild references
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  // Signals
  loading = signal(true);
  payments = signal<PaymentRequestDto[]>([]);
  totalPayments = signal(0);

  // Selection
  selection = new SelectionModel<PaymentRequestDto>(true, []);
  selectedCount = signal(0);
  selectedAmount = signal(0);

  // Filters
  statusFilter = new FormControl('pending');
  methodFilter = new FormControl<number | null>(null);
  amountFilter = new FormControl('all');
  searchControl = new FormControl('');

  // Table
  displayedColumns: string[] = ['select', 'user', 'amount', 'method', 'phone', 'date', 'days'];
  dataSource = new MatTableDataSource<PaymentRequestDto>([]);

  // Pagination
  currentPage = 1;
  pageSize = 50;
  pageSizeOptions = [20, 50, 100, 200];

  // Bulk operation state
  bulkOperation = signal<BulkOperation | null>(null);
  operationStep = signal<'selection' | 'confirmation' | 'processing' | 'result'>('selection');
  rejectReason = new FormControl('');

  // Predefined reject reasons
  rejectReasons = [
    'Informations incorrectes',
    'Numéro de téléphone invalide',
    'Compte non vérifié',
    'Activité suspecte',
    'Montant incorrect',
    'Duplicata',
    'Demande annulée par l\'utilisateur'
  ];

  // Payment methods
  paymentMethods = signal<any[]>([
    { id: 1, name: 'Orange Money', provider: 'orange_money' },
    { id: 2, name: 'Wave', provider: 'wave' },
    { id: 3, name: 'MTN Money', provider: 'mtn_money' },
    { id: 4, name: 'PayDunya', provider: 'paydunya' }
  ]);

  // Stats
  stats = signal({
    totalSelected: 0,
    totalAmount: 0,
    byProvider: new Map<string, { count: number; amount: number }>(),
    averageAmount: 0,
    minAmount: 0,
    maxAmount: 0
  });

  constructor(
    private paymentsService: PaymentsService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadPayments();
    this.setupListeners();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  ngAfterViewInit() {
    this.dataSource.sort = this.sort;
  }

  private setupListeners(): void {
    // Selection changes
    this.selection.changed
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.updateSelectionStats();
      });

    // Filter changes
    this.statusFilter.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.loadPayments());

    this.methodFilter.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.applyFilters());

    this.amountFilter.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.applyFilters());

    this.searchControl.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.applyFilters());
  }

  public loadPayments(): void {
    this.loading.set(true);

    const status = (this.statusFilter.value || 'pending') as PaymentStatus;

    this.paymentsService.getAllPayments({
      page: this.currentPage,
      limit: this.pageSize,
      status: status
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (response: any) => {
          this.payments.set(response.data);
          this.totalPayments.set(response.meta.total);
          this.dataSource.data = response.data;
          this.loading.set(false);
          this.selection.clear();
        },
        (error) => {
          console.error('Error loading payments:', error);
          this.loading.set(false);
        }
      );
  }

  private applyFilters(): void {
    let filteredData = this.payments();

    // Method filter
    if (this.methodFilter.value) {
      filteredData = filteredData.filter(p =>
        p.payment_method?.id === this.methodFilter.value
      );
    }

    // Amount filter
    const amountFilter = this.amountFilter.value;
    if (amountFilter !== 'all') {
      switch (amountFilter) {
        case 'small':
          filteredData = filteredData.filter(p => p.amount_requested < 500000);
          break;
        case 'medium':
          filteredData = filteredData.filter(p =>
            p.amount_requested >= 500000 && p.amount_requested < 2000000
          );
          break;
        case 'large':
          filteredData = filteredData.filter(p => p.amount_requested >= 2000000);
          break;
      }
    }

    // Search filter
    const search = this.searchControl.value?.toLowerCase();
    if (search) {
      filteredData = filteredData.filter(p =>
        p.user?.firstname?.toLowerCase().includes(search) ||
        p.user?.lastname?.toLowerCase().includes(search) ||
        p.user?.email?.toLowerCase().includes(search) ||
        p.user?.phone?.includes(search)
      );
    }

    this.dataSource.data = filteredData;
  }

  private updateSelectionStats(): void {
    const selected = this.selection.selected;
    this.selectedCount.set(selected.length);

    if (selected.length === 0) {
      this.stats.set({
        totalSelected: 0,
        totalAmount: 0,
        byProvider: new Map(),
        averageAmount: 0,
        minAmount: 0,
        maxAmount: 0
      });
      this.selectedAmount.set(0);
      return;
    }

    let totalAmount = 0;
    const byProvider = new Map<string, { count: number; amount: number }>();
    let minAmount = Infinity;
    let maxAmount = 0;

    selected.forEach(payment => {
      totalAmount += payment.amount_requested;

      const provider = payment.payment_method?.provider || 'unknown';
      const providerStats = byProvider.get(provider) || { count: 0, amount: 0 };
      providerStats.count++;
      providerStats.amount += payment.amount_requested;
      byProvider.set(provider, providerStats);

      minAmount = Math.min(minAmount, payment.amount_requested);
      maxAmount = Math.max(maxAmount, payment.amount_requested);
    });

    this.stats.set({
      totalSelected: selected.length,
      totalAmount,
      byProvider,
      averageAmount: totalAmount / selected.length,
      minAmount,
      maxAmount
    });

    this.selectedAmount.set(totalAmount);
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

  selectAll(): void {
    this.dataSource.data.forEach(row => this.selection.select(row));
  }

  selectByProvider(provider: string): void {
    this.selection.clear();
    this.dataSource.data
      .filter(p => p.payment_method?.provider === provider)
      .forEach(row => this.selection.select(row));
  }

  selectByAmount(type: 'small' | 'medium' | 'large'): void {
    this.selection.clear();
    let filtered = this.dataSource.data;

    switch (type) {
      case 'small':
        filtered = filtered.filter(p => p.amount_requested < 500000);
        break;
      case 'medium':
        filtered = filtered.filter(p =>
          p.amount_requested >= 500000 && p.amount_requested < 2000000
        );
        break;
      case 'large':
        filtered = filtered.filter(p => p.amount_requested >= 2000000);
        break;
    }

    filtered.forEach(row => this.selection.select(row));
  }

  // Bulk operations
  startBulkApprove(): void {
    if (this.selection.selected.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Aucune sélection',
        text: 'Veuillez sélectionner au moins un paiement',
        confirmButtonColor: '#f97316'
      });
      return;
    }

    this.bulkOperation.set({
      type: 'approve',
      selectedIds: this.selection.selected.map(p => p.id),
      totalAmount: this.selectedAmount(),
      status: 'pending',
      progress: 0
    });

    this.operationStep.set('confirmation');
  }

  startBulkReject(): void {
    if (this.selection.selected.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Aucune sélection',
        text: 'Veuillez sélectionner au moins un paiement',
        confirmButtonColor: '#f97316'
      });
      return;
    }

    this.bulkOperation.set({
      type: 'reject',
      selectedIds: this.selection.selected.map(p => p.id),
      totalAmount: this.selectedAmount(),
      status: 'pending',
      progress: 0
    });

    this.operationStep.set('confirmation');
  }

  confirmOperation(): void {
    const operation = this.bulkOperation();
    if (!operation) return;

    if (operation.type === 'reject' && !this.rejectReason.value) {
      Swal.fire({
        icon: 'warning',
        title: 'Raison requise',
        text: 'Veuillez fournir une raison pour le rejet',
        confirmButtonColor: '#f97316'
      });
      return;
    }

    operation.reason = this.rejectReason.value || undefined;
    this.operationStep.set('processing');
    this.processBulkOperation();
  }

  private processBulkOperation(): void {
    const operation = this.bulkOperation();
    if (!operation) return;

    operation.status = 'processing';

    this.paymentsService.bulkProcess({
      ids: operation.selectedIds,
      action: operation.type,
      reason: operation.reason
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (result) => {
          operation.results = result;
          operation.status = 'completed';
          operation.progress = 100;
          this.operationStep.set('result');
          this.bulkOperation.set(operation);

          // Reload payments after operation
          this.loadPayments();
        },
        (error) => {
          operation.status = 'failed';
          this.operationStep.set('result');

          Swal.fire({
            icon: 'error',
            title: 'Erreur',
            text: 'Une erreur est survenue lors du traitement',
            confirmButtonColor: '#f97316'
          });
        }
      );
  }

  resetOperation(): void {
    this.bulkOperation.set(null);
    this.operationStep.set('selection');
    this.rejectReason.reset();
    this.selection.clear();
  }

  // Navigation
  viewDetails(payment: PaymentRequestDto): void {
    this.router.navigate(['/payments', payment.id]);
  }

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

  getDaysSince(date: string | Date): number {
    const requested = new Date(date);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - requested.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  getProviderBadge(provider: string): any {
    return this.paymentsService.getProviderBadge(provider);
  }

  getSelectedIdsLength(): number {
    return this.bulkOperation()?.selectedIds?.length || 0;
  }

  getFailedLength(): number {
    return this.bulkOperation()?.results?.failed?.length || 0;
  }

  getSuccessLength(): number {
    return this.bulkOperation()?.results?.success?.length || 0;
  }

  hasFailedResults(): boolean {
    return this.getFailedLength() > 0;
  }

  isOperationSuccess(): boolean {
    return this.getFailedLength() === 0;
  }

  getFailedResults(): Array<{ id: number; error: string }> {
    return this.bulkOperation()?.results?.failed || [];
  }

}
