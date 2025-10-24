// projects/admin-app/src/app/features/payments/components/payment-dashboard/payment-dashboard.component.ts
import { Component, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Subject, takeUntil, forkJoin } from 'rxjs';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatBadgeModule } from '@angular/material/badge';

// Chart.js
import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);

// Services

import Swal from 'sweetalert2';

// Interfaces

import {PaymentsService} from 'shared-services';
import {DashboardStatsDto, PaymentRequestDto} from '@services/payments/payment.dto';

interface DashboardCard {
  title: string;
  value: number | string;
  icon: string;
  color: string;
  bgColor: string;
  trend?: {
    value: number;
    isUp: boolean;
  };
  route?: string;
}

@Component({
  selector: 'app-payment-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatMenuModule,
    MatDividerModule,
    MatBadgeModule
  ],
  templateUrl: './payment-dashboard.component.html',
  styleUrls: ['./payment-dashboard.component.scss']
})
export class PaymentDashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  // Charts
  private paymentChart: Chart | null = null;
  private providerChart: Chart | null = null;

  // Signals
  loading = signal(true);
  dashboardStats = signal<DashboardStatsDto | null>(null);
  pendingPayments = signal<PaymentRequestDto[]>([]);
  recentPayments = signal<PaymentRequestDto[]>([]);

  // Computed values
  statsCards = computed<DashboardCard[]>(() => {
    const stats = this.dashboardStats();
    if (!stats) return [];

    return [
      {
        title: 'En attente',
        value: stats.counts.pending,
        icon: 'schedule',
        color: '#f59e0b',
        bgColor: 'bg-amber-100',
        trend: { value: 12, isUp: true },
        route: '/payments/pending'
      },
      {
        title: 'En traitement',
        value: stats.counts.processing,
        icon: 'sync',
        color: '#3b82f6',
        bgColor: 'bg-blue-100'
      },
      {
        title: 'Complétés',
        value: stats.counts.completed,
        icon: 'check_circle',
        color: '#10b981',
        bgColor: 'bg-green-100',
        trend: { value: 8, isUp: true }
      },
      {
        title: 'Échoués',
        value: stats.counts.failed,
        icon: 'error',
        color: '#ef4444',
        bgColor: 'bg-red-100',
        trend: { value: 3, isUp: false }
      },
      {
        title: "Aujourd'hui",
        value: stats.amounts.todayFormatted,
        icon: 'today',
        color: '#f97316',
        bgColor: 'bg-orange-100',
        trend: { value: 25, isUp: true }
      },
      {
        title: 'Ce mois',
        value: stats.amounts.monthFormatted,
        icon: 'calendar_month',
        color: '#8b5cf6',
        bgColor: 'bg-purple-100',
        trend: { value: 15, isUp: true }
      }
    ];
  });

  // Table columns
  displayedColumns = ['user', 'amount', 'method', 'status', 'date', 'actions'];

  constructor(
    private paymentsService: PaymentsService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadDashboardData();
    this.initializeCharts();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();

    // Destroy charts
    if (this.paymentChart) this.paymentChart.destroy();
    if (this.providerChart) this.providerChart.destroy();
  }

  private loadDashboardData(): void {
    this.loading.set(true);

    forkJoin({
      stats: this.paymentsService.getDashboardStats(),
      pending: this.paymentsService.getPendingPayments(1, 5),
      recent: this.paymentsService.getAllPayments({
        page: 1,
        limit: 10,
        status: 'completed'
      })
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.dashboardStats.set(data.stats);
          this.pendingPayments.set(data.pending.data);
          this.recentPayments.set(data.recent.data);
          this.loading.set(false);

          // Update charts with data
          this.updateCharts(data.stats);
        },
        error: (error) => {
          console.error('Error loading dashboard:', error);
          Swal.fire({
            icon: 'error',
            title: 'Erreur',
            text: 'Erreur lors du chargement du tableau de bord',
            confirmButtonColor: '#f97316'
          });
          this.loading.set(false);
        }
      });
  }

  private initializeCharts(): void {
    // Wait for DOM to be ready
    setTimeout(() => {
      this.createPaymentTrendChart();
      this.createProviderChart();
    }, 100);
  }

  private createPaymentTrendChart(): void {
    const canvas = document.getElementById('paymentTrendChart') as HTMLCanvasElement;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    this.paymentChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: this.getLast7Days(),
        datasets: [{
          label: 'Montants (FCFA)',
          data: [45000, 52000, 38000, 65000, 48000, 73000, 58000],
          borderColor: '#f97316',
          backgroundColor: 'rgba(249, 115, 22, 0.1)',
          tension: 0.4,
          fill: true,
          pointRadius: 4,
          pointBackgroundColor: '#f97316',
          pointBorderColor: '#fff',
          pointBorderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            padding: 12,
            cornerRadius: 8,
            titleFont: { size: 14 },
            bodyFont: { size: 13 },
            callbacks: {
              label: (context) => {
                return `${this.paymentsService.formatAmount(context?.parsed.y!)}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: '#6b7280',
              font: { size: 11 }
            }
          },
          y: {
            grid: {
              color: 'rgba(229, 231, 235, 0.5)',
            },
            ticks: {
              color: '#6b7280',
              font: { size: 11 },
              callback: (value) => {
                return `${(value as number) / 1000}k`;
              }
            }
          }
        }
      }
    });
  }

  private createProviderChart(): void {
    const canvas = document.getElementById('providerChart') as HTMLCanvasElement;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    this.providerChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Orange Money', 'Wave', 'MTN Money', 'PayDunya', 'Autres'],
        datasets: [{
          data: [35, 25, 20, 15, 5],
          backgroundColor: [
            '#ff6600',
            '#0066ff',
            '#ffcc00',
            '#28a745',
            '#9ca3af'
          ],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 15,
              font: { size: 11 },
              color: '#6b7280'
            }
          },
          tooltip: {
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              label: (context) => {
                return `${context.label}: ${context.parsed}%`;
              }
            }
          }
        }
      }
    });
  }

  private updateCharts(stats: DashboardStatsDto): void {
    // Update charts with real data if available
    if (stats.trends?.daily && this.paymentChart) {
      const labels = stats.trends.daily.map(d => d.date);
      const data = stats.trends.daily.map(d => d.amount);

      this.paymentChart.data.labels = labels;
      this.paymentChart.data.datasets[0].data = data;
      this.paymentChart.update();
    }
  }

  private getLast7Days(): string[] {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      days.push(date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }));
    }
    return days;
  }

  // Actions
  approvePayment(payment: PaymentRequestDto): void {
    Swal.fire({
      title: 'Confirmer l\'approbation',
      text: `Approuver le paiement de ${this.formatAmount(payment.amount_requested)} pour ${payment.user?.firstname} ${payment.user?.lastname} ?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#f97316',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Oui, approuver',
      cancelButtonText: 'Annuler'
    }).then((result) => {
      if (result.isConfirmed) {
        this.paymentsService.approvePayment(payment.id)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: () => {
              Swal.fire({
                icon: 'success',
                title: 'Succès',
                text: 'Paiement approuvé avec succès',
                confirmButtonColor: '#f97316',
                timer: 2000,
                showConfirmButton: false
              });
              this.loadDashboardData();
            },
            error: (error) => {
              Swal.fire({
                icon: 'error',
                title: 'Erreur',
                text: 'Erreur lors de l\'approbation du paiement',
                confirmButtonColor: '#f97316'
              });
            }
          });
      }
    });
  }

  rejectPayment(payment: PaymentRequestDto): void {
    Swal.fire({
      title: 'Rejeter le paiement',
      text: `Rejeter le paiement de ${this.formatAmount(payment.amount_requested)} ?`,
      input: 'textarea',
      inputLabel: 'Raison du rejet',
      inputPlaceholder: 'Entrez la raison du rejet...',
      inputAttributes: {
        'aria-label': 'Raison du rejet'
      },
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Rejeter',
      cancelButtonText: 'Annuler',
      inputValidator: (value) => {
        if (!value) {
          return 'Vous devez entrer une raison !';
        }
        return null;
      }
    }).then((result) => {
      if (result.isConfirmed && result.value) {
        this.paymentsService.rejectPayment(payment.id, result.value)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: () => {
              Swal.fire({
                icon: 'success',
                title: 'Paiement rejeté',
                text: 'Le paiement a été rejeté avec succès',
                confirmButtonColor: '#f97316',
                timer: 2000,
                showConfirmButton: false
              });
              this.loadDashboardData();
            },
            error: (error) => {
              Swal.fire({
                icon: 'error',
                title: 'Erreur',
                text: 'Erreur lors du rejet du paiement',
                confirmButtonColor: '#f97316'
              });
            }
          });
      }
    });
  }

  viewPaymentDetails(payment: PaymentRequestDto): void {
    this.router.navigate(['/payments', payment.id]);
  }

  checkAllStatuses(): void {
    Swal.fire({
      title: 'Vérification en cours',
      text: 'Vérification des statuts PayDunya...',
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
                <p><strong>${result.updated}</strong> paiements mis à jour</p>
              </div>
            `,
            confirmButtonColor: '#f97316'
          });
          this.loadDashboardData();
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

  navigateTo(route?: string): void {
    if (route) {
      this.router.navigate([route]);
    }
  }

  // Helpers
  getStatusBadge(status: string): any {
    return this.paymentsService.getStatusBadge(status as any);
  }

  getProviderBadge(provider: string): any {
    return this.paymentsService.getProviderBadge(provider);
  }

  formatAmount(amount: number): string {
    return this.paymentsService.formatAmount(amount);
  }

  formatDate(date: string | Date): string {
    return this.paymentsService.formatDate(date);
  }
}
