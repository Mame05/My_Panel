// projects/admin-app/src/app/features/payments/components/payment-reports/payment-reports.component.ts
import { Component, OnInit, OnDestroy, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatTabsModule } from '@angular/material/tabs';
import { MatExpansionModule } from '@angular/material/expansion';

// Chart.js
import { Chart, registerables } from 'chart.js';

// Services & Interfaces

import Swal from 'sweetalert2';
import {PaymentStatus} from '@services/payments';
import {PaymentsService} from 'shared-services';
import {PaymentRequestDto} from '@services/payments/payment.dto';

Chart.register(...registerables);

interface ReportStats {
  totalPayments: number;
  totalAmount: number;
  averageAmount: number;
  successRate: number;
  processingTime: number; // Average in hours
  topProvider: { name: string; amount: number; count: number };
  topUser: { name: string; amount: number; count: number };
}

interface ProviderStats {
  provider: string;
  count: number;
  amount: number;
  successRate: number;
  avgAmount: number;
  fees: number;
}

@Component({
  selector: 'app-payment-reports',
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
    MatTooltipModule,
    MatDividerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatTabsModule,
    MatExpansionModule
  ],
  templateUrl: './payment-reports.component.html',
  styleUrl: './payment-reports.component.scss'
})
export class PaymentReportsComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  // Signals
  loading = signal(false);
  generating = signal(false);
  currentPeriod = signal<'day' | 'week' | 'month' | 'year' | 'custom'>('month');

  // Stats
  reportStats = signal<ReportStats>({
    totalPayments: 0,
    totalAmount: 0,
    averageAmount: 0,
    successRate: 0,
    processingTime: 0,
    topProvider: { name: '', amount: 0, count: 0 },
    topUser: { name: '', amount: 0, count: 0 }
  });

  providerStats = signal<ProviderStats[]>([]);
  monthlyTrends = signal<any[]>([]);

  // Forms
  reportForm = new FormGroup({
    dateFrom: new FormControl<Date>(new Date(new Date().setMonth(new Date().getMonth() - 1))),
    dateTo: new FormControl<Date>(new Date()),
    status: new FormControl<PaymentStatus | 'all'>('all'),
    provider: new FormControl<string>('all'),
    minAmount: new FormControl<number | null>(null),
    maxAmount: new FormControl<number | null>(null)
  });

  // Charts
  @ViewChild('trendChart') trendChartCanvas: any;
  @ViewChild('providerChart') providerChartCanvas: any;
  @ViewChild('statusChart') statusChartCanvas: any;
  @ViewChild('hourlyChart') hourlyChartCanvas: any;

  trendChart: Chart | null = null;
  providerChart: Chart | null = null;
  statusChart: Chart | null = null;
  hourlyChart: Chart | null = null;

  // Table for provider stats
  providerColumns: string[] = ['provider', 'count', 'amount', 'avgAmount', 'successRate', 'fees'];
  providerDataSource = new MatTableDataSource<ProviderStats>([]);

  // Available providers
  providers = [
    { value: 'all', label: 'Tous les providers' },
    { value: 'orange_money', label: 'Orange Money' },
    { value: 'wave', label: 'Wave' },
    { value: 'mtn_money', label: 'MTN Money' },
    { value: 'paydunya', label: 'PayDunya' }
  ];

  // Available statuses
  statuses = [
    { value: 'all', label: 'Tous les statuts' },
    { value: 'pending', label: 'En attente' },
    { value: 'processing', label: 'En traitement' },
    { value: 'completed', label: 'Complété' },
    { value: 'failed', label: 'Échoué' },
    { value: 'cancelled', label: 'Annulé' }
  ];

  constructor(
    private paymentsService: PaymentsService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadReportData();
    this.setupFormListeners();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.destroyCharts();
  }

  ngAfterViewInit() {
    setTimeout(() => {
      this.initializeCharts();
    }, 500);
  }

  private setupFormListeners(): void {
    this.reportForm.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.loadReportData();
      });
  }

  private loadReportData(): void {
    this.loading.set(true);

    const filters = this.getFilters();

    // Load payment data
    this.paymentsService.getAllPayments({
      ...filters,
      limit: 1000 // Get more data for reports
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (response) => {
          this.processReportData(response.data);
          this.loading.set(false);
        },
        (error) => {
          console.error('Error loading report data:', error);
          this.loading.set(false);
        }
      );
  }

  private getFilters(): any {
    const formValue = this.reportForm.value;
    const filters: any = {};

    if (formValue.dateFrom) {
      filters.date_from = formValue.dateFrom.toISOString();
    }
    if (formValue.dateTo) {
      filters.date_to = formValue.dateTo.toISOString();
    }
    if (formValue.status && formValue.status !== 'all') {
      filters.status = formValue.status;
    }
    if (formValue.minAmount) {
      filters.min_amount = formValue.minAmount;
    }
    if (formValue.maxAmount) {
      filters.max_amount = formValue.maxAmount;
    }

    return filters;
  }

  private processReportData(payments: PaymentRequestDto[]): void {
    // Calculate general stats
    const stats: ReportStats = {
      totalPayments: payments.length,
      totalAmount: payments.reduce((sum, p) => sum + p.amount_requested, 0),
      averageAmount: payments.length > 0 ?
        payments.reduce((sum, p) => sum + p.amount_requested, 0) / payments.length : 0,
      successRate: payments.length > 0 ?
        (payments.filter(p => p.status === 'completed').length / payments.length) * 100 : 0,
      processingTime: this.calculateAvgProcessingTime(payments),
      topProvider: this.getTopProvider(payments),
      topUser: this.getTopUser(payments)
    };

    this.reportStats.set(stats);

    // Calculate provider stats
    const providerStatsMap = new Map<string, ProviderStats>();

    payments.forEach(payment => {
      const provider = payment.payment_method?.provider || 'unknown';
      const existing = providerStatsMap.get(provider) || {
        provider,
        count: 0,
        amount: 0,
        successRate: 0,
        avgAmount: 0,
        fees: 0
      };

      existing.count++;
      existing.amount += payment.amount_requested;
      existing.fees += payment.fees;

      providerStatsMap.set(provider, existing);
    });

    // Calculate success rates and averages
    providerStatsMap.forEach((stats, provider) => {
      const providerPayments = payments.filter(p => p.payment_method?.provider === provider);
      const completed = providerPayments.filter(p => p.status === 'completed').length;

      stats.successRate = providerPayments.length > 0 ?
        (completed / providerPayments.length) * 100 : 0;
      stats.avgAmount = stats.count > 0 ? stats.amount / stats.count : 0;
    });

    this.providerStats.set(Array.from(providerStatsMap.values()));
    this.providerDataSource.data = Array.from(providerStatsMap.values());

    // Update charts
    this.updateCharts(payments);
  }

  private calculateAvgProcessingTime(payments: PaymentRequestDto[]): number {
    const completed = payments.filter(p => p.status === 'completed' && p.completed_at);
    if (completed.length === 0) return 0;

    const totalHours = completed.reduce((sum, p) => {
      const requested = new Date(p.requested_at);
      const completed = new Date(p.completed_at!);
      const hours = (completed.getTime() - requested.getTime()) / (1000 * 60 * 60);
      return sum + hours;
    }, 0);

    return totalHours / completed.length;
  }

  private getTopProvider(payments: PaymentRequestDto[]): any {
    const providerMap = new Map<string, { name: string; amount: number; count: number }>();

    payments.forEach(p => {
      const provider = p.payment_method?.name || 'Unknown';
      const existing = providerMap.get(provider) || { name: provider, amount: 0, count: 0 };
      existing.amount += p.amount_requested;
      existing.count++;
      providerMap.set(provider, existing);
    });

    const sorted = Array.from(providerMap.values()).sort((a, b) => b.amount - a.amount);
    return sorted[0] || { name: 'N/A', amount: 0, count: 0 };
  }

  private getTopUser(payments: PaymentRequestDto[]): any {
    const userMap = new Map<string, { name: string; amount: number; count: number }>();

    payments.forEach(p => {
      const userName = `${p.user?.firstname} ${p.user?.lastname}`;
      const existing = userMap.get(userName) || { name: userName, amount: 0, count: 0 };
      existing.amount += p.amount_requested;
      existing.count++;
      userMap.set(userName, existing);
    });

    const sorted = Array.from(userMap.values()).sort((a, b) => b.amount - a.amount);
    return sorted[0] || { name: 'N/A', amount: 0, count: 0 };
  }

  private initializeCharts(): void {
    this.destroyCharts();

    // Initialize with empty data
    this.initTrendChart();
    this.initProviderChart();
    this.initStatusChart();
    this.initHourlyChart();
  }

  private destroyCharts(): void {
    if (this.trendChart) this.trendChart.destroy();
    if (this.providerChart) this.providerChart.destroy();
    if (this.statusChart) this.statusChart.destroy();
    if (this.hourlyChart) this.hourlyChart.destroy();
  }

  private initTrendChart(): void {
    const canvas = this.trendChartCanvas?.nativeElement;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    this.trendChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: 'Montant',
          data: [],
          borderColor: '#f97316',
          backgroundColor: 'rgba(249, 115, 22, 0.1)',
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        }
      }
    });
  }

  private initProviderChart(): void {
    const canvas = this.providerChartCanvas?.nativeElement;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    this.providerChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: [],
        datasets: [{
          data: [],
          backgroundColor: [
            '#ff6600',
            '#0066ff',
            '#ffcc00',
            '#28a745',
            '#e60000'
          ]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });
  }

  private initStatusChart(): void {
    const canvas = this.statusChartCanvas?.nativeElement;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    this.statusChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['En attente', 'En cours', 'Complété', 'Échoué', 'Annulé'],
        datasets: [{
          label: 'Nombre',
          data: [],
          backgroundColor: [
            '#f59e0b',
            '#3b82f6',
            '#10b981',
            '#ef4444',
            '#6b7280'
          ]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });
  }

  private initHourlyChart(): void {
    const canvas = this.hourlyChartCanvas?.nativeElement;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    this.hourlyChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: Array.from({length: 24}, (_, i) => `${i}h`),
        datasets: [{
          label: 'Paiements',
          data: new Array(24).fill(0),
          backgroundColor: 'rgba(249, 115, 22, 0.6)'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });
  }

  private updateCharts(payments: PaymentRequestDto[]): void {
    this.updateTrendChart(payments);
    this.updateProviderChart(payments);
    this.updateStatusChart(payments);
    this.updateHourlyChart(payments);
  }

  private updateTrendChart(payments: PaymentRequestDto[]): void {
    if (!this.trendChart) return;

    // Group by day
    const dailyData = new Map<string, number>();

    payments.forEach(p => {
      const date = new Date(p.requested_at).toLocaleDateString();
      dailyData.set(date, (dailyData.get(date) || 0) + p.amount_requested);
    });

    const sortedDates = Array.from(dailyData.keys()).sort();

    this.trendChart.data.labels = sortedDates;
    this.trendChart.data.datasets[0].data = sortedDates.map(date => dailyData.get(date) || 0);
    this.trendChart.update();
  }

  private updateProviderChart(payments: PaymentRequestDto[]): void {
    if (!this.providerChart) return;

    const providerData = new Map<string, number>();

    payments.forEach(p => {
      const provider = p.payment_method?.name || 'Unknown';
      providerData.set(provider, (providerData.get(provider) || 0) + 1);
    });

    this.providerChart.data.labels = Array.from(providerData.keys());
    this.providerChart.data.datasets[0].data = Array.from(providerData.values());
    this.providerChart.update();
  }

  private updateStatusChart(payments: PaymentRequestDto[]): void {
    if (!this.statusChart) return;

    const statusCount = {
      pending: payments.filter(p => p.status === 'pending').length,
      processing: payments.filter(p => p.status === 'processing').length,
      completed: payments.filter(p => p.status === 'completed').length,
      failed: payments.filter(p => p.status === 'failed').length,
      cancelled: payments.filter(p => p.status === 'cancelled').length
    };

    this.statusChart.data.datasets[0].data = [
      statusCount.pending,
      statusCount.processing,
      statusCount.completed,
      statusCount.failed,
      statusCount.cancelled
    ];
    this.statusChart.update();
  }

  private updateHourlyChart(payments: PaymentRequestDto[]): void {
    if (!this.hourlyChart) return;

    const hourlyData = new Array(24).fill(0);

    payments.forEach(p => {
      const hour = new Date(p.requested_at).getHours();
      hourlyData[hour]++;
    });

    this.hourlyChart.data.datasets[0].data = hourlyData;
    this.hourlyChart.update();
  }

  // Export functions
  async exportCSV(): Promise<void> {
    this.generating.set(true);

    try {
      const filters = this.getFilters();
      const blob = await this.paymentsService.exportPayments('csv', filters)
        .pipe(takeUntil(this.destroy$))
        .toPromise();

      if (blob) {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `rapport-paiements-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);

        Swal.fire({
          icon: 'success',
          title: 'Export réussi',
          text: 'Le fichier CSV a été téléchargé',
          confirmButtonColor: '#f97316',
          timer: 2000
        });
      }
    } catch (error) {
      console.error('Export error:', error);
      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: 'Impossible d\'exporter les données',
        confirmButtonColor: '#f97316'
      });
    } finally {
      this.generating.set(false);
    }
  }

  async exportExcel(): Promise<void> {
    this.generating.set(true);

    try {
      const filters = this.getFilters();
      const blob = await this.paymentsService.exportPayments('excel', filters)
        .pipe(takeUntil(this.destroy$))
        .toPromise();

      if (blob) {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `rapport-paiements-${new Date().toISOString().split('T')[0]}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);

        Swal.fire({
          icon: 'success',
          title: 'Export réussi',
          text: 'Le fichier Excel a été téléchargé',
          confirmButtonColor: '#f97316',
          timer: 2000
        });
      }
    } catch (error) {
      console.error('Export error:', error);
      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: 'Impossible d\'exporter les données',
        confirmButtonColor: '#f97316'
      });
    } finally {
      this.generating.set(false);
    }
  }

  printReport(): void {
    window.print();
  }

  // Period selection
  setPeriod(period: 'day' | 'week' | 'month' | 'year'): void {
    this.currentPeriod.set(period);
    const now = new Date();
    let dateFrom: Date;

    switch(period) {
      case 'day':
        dateFrom = new Date(now.setHours(0, 0, 0, 0));
        break;
      case 'week':
        dateFrom = new Date(now.setDate(now.getDate() - 7));
        break;
      case 'month':
        dateFrom = new Date(now.setMonth(now.getMonth() - 1));
        break;
      case 'year':
        dateFrom = new Date(now.setFullYear(now.getFullYear() - 1));
        break;
    }

    this.reportForm.patchValue({
      dateFrom: dateFrom,
      dateTo: new Date()
    });
  }

  // Helpers
  formatAmount(amount: number): string {
    return this.paymentsService.formatAmount(amount);
  }

  formatDate(date: Date | string): string {
    return this.paymentsService.formatDate(date);
  }

  getProviderBadge(provider: string): any {
    return this.paymentsService.getProviderBadge(provider);
  }
}
