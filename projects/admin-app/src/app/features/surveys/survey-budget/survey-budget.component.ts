// ================================================================
// SURVEY BUDGET COMPONENT - VERSION PRO
// ================================================================

import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// Angular Material
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';

// Chart.js
import { Chart, registerables } from 'chart.js';

// Services
import { SurveysService, Survey } from 'shared-services';
import {MatPaginator} from '@angular/material/paginator';
import {PageEvent} from '@angular/material/paginator';

Chart.register(...registerables);

// ================================================================
// INTERFACES
// ================================================================

interface BudgetSimple {
  surveyId: number;
  title: string;
  status: string;
  maxParticipants: number;
  completedParticipants: number;
  pointsPerResponse: number;
  budgetPrevu: number;
  depenseActuelle: number;
  reste: number;
  pourcentageUtilise: number;
}

// ================================================================
// COMPONENT
// ================================================================

@Component({
  selector: 'app-survey-budget',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatProgressBarModule,
    MatChipsModule,
    MatMenuModule,
    MatTooltipModule,
    MatSnackBarModule,
    MatExpansionModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDividerModule,
    MatPaginator
  ],
  templateUrl: './survey-budget.component.html',
  styleUrls: ['./survey-budget.component.scss']
})
export class SurveyBudgetComponent implements OnInit, OnDestroy {

  private surveysService = inject(SurveysService);
  private snackBar = inject(MatSnackBar);

  // ✅ PAGINATION
  currentPage = signal(0);
  pageSize = signal(10);

  // ══════════════════════════════════════════════════════════════
  // SIGNALS
  // ══════════════════════════════════════════════════════════════

  budgetData = signal<BudgetSimple[]>([]);
  isLoading = signal(false);

  // KPI
  budgetTotalPrevu = signal(0);
  totalDepense = signal(0);
  totalReste = signal(0);

  // ✅ CORRECTION : Sondages actifs seulement
  sondagesActifs = computed(() => {
    return this.budgetData().filter(b => b.status === 'active').length;
  });

  // Filtres
  searchTerm = signal('');
  statusFilter = signal('');
  budgetMin = signal<number | null>(null);
  budgetMax = signal<number | null>(null);
  filtersExpanded = signal(false);
  sortBy = signal('title');

  // Computed
  filteredData = computed(() => {
    let data = this.budgetData();

    // Filtre recherche
    const search = this.searchTerm().toLowerCase();
    if (search) {
      data = data.filter(b => b.title.toLowerCase().includes(search));
    }

    // Filtre statut
    if (this.statusFilter()) {
      data = data.filter(b => b.status === this.statusFilter());
    }

    // Filtre budget
    if (this.budgetMin() !== null) {
      data = data.filter(b => b.budgetPrevu >= this.budgetMin()!);
    }
    if (this.budgetMax() !== null) {
      data = data.filter(b => b.budgetPrevu <= this.budgetMax()!);
    }

    return data;
  });

  hasActiveFilters = computed(() => {
    return !!(this.searchTerm() || this.statusFilter() ||
      this.budgetMin() !== null || this.budgetMax() !== null);
  });

  activeFiltersCount = computed(() => {
    let count = 0;
    if (this.searchTerm()) count++;
    if (this.statusFilter()) count++;
    if (this.budgetMin() !== null) count++;
    if (this.budgetMax() !== null) count++;
    return count;
  });

  displayedColumns: string[] = [
    'title',
    'status',
    'budgetPrevu',
    'depense',
    'reste',
    'progress',
    'actions'
  ];

  private budgetChart: Chart | null = null;

  // Computed pour données paginées
  paginatedData = computed(() => {
    const data = this.filteredData();
    const startIndex = this.currentPage() * this.pageSize();
    const endIndex = startIndex + this.pageSize();
    return data.slice(startIndex, endIndex);
  });


  // ✅ MÉTHODE PAGINATION
  onPageChange(event: PageEvent): void {
    this.currentPage.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
  }

  // ✅ HELPER POUR AFFICHER RANGE
  getDisplayRange(): string {
    const total = this.filteredData().length;
    if (total === 0) return '0';

    const start = this.currentPage() * this.pageSize() + 1;
    const end = Math.min((this.currentPage() + 1) * this.pageSize(), total);

    return `${start}-${end}`;
  }

  // ══════════════════════════════════════════════════════════════
  // LIFECYCLE
  // ══════════════════════════════════════════════════════════════

  ngOnInit(): void {
    this.loadBudgets();
  }

  ngOnDestroy(): void {
    this.budgetChart?.destroy();
  }

  // ══════════════════════════════════════════════════════════════
  // CHARGEMENT
  // ══════════════════════════════════════════════════════════════

  async loadBudgets(): Promise<void> {
    this.isLoading.set(true);

    try {
      const response = await this.surveysService.getAllSurveys({
        page: 1,
        limit: 100
      }).toPromise();

      if (response?.data) {
        const budgets = response.data.map(survey => this.calculateBudget(survey));
        this.budgetData.set(budgets);
        this.calculateTotals(budgets);

        setTimeout(() => this.createBudgetChart(), 100);

        this.showNotification('Budgets chargés avec succès', 'success');
      }
    } catch (error) {
      console.error('Erreur:', error);
      this.showNotification('Erreur lors du chargement', 'error');
    } finally {
      this.isLoading.set(false);
    }
  }

  private calculateBudget(survey: Survey): BudgetSimple {
    const pointsPerResponse = survey.points_reward || 0;
    const maxParticipants = survey.max_participants || 1000;
    const completedParticipants = survey.completed_participants || 0;

    const budgetPrevu = pointsPerResponse * maxParticipants;
    const depenseActuelle = pointsPerResponse * completedParticipants;
    const reste = budgetPrevu - depenseActuelle;
    const pourcentageUtilise = budgetPrevu > 0 ? (depenseActuelle / budgetPrevu) * 100 : 0;

    return {
      surveyId: survey.id,
      title: survey.title,
      status: survey.status,
      maxParticipants,
      completedParticipants,
      pointsPerResponse,
      budgetPrevu,
      depenseActuelle,
      reste,
      pourcentageUtilise
    };
  }

  private calculateTotals(budgets: BudgetSimple[]): void {
    this.budgetTotalPrevu.set(budgets.reduce((sum, b) => sum + b.budgetPrevu, 0));
    this.totalDepense.set(budgets.reduce((sum, b) => sum + b.depenseActuelle, 0));
    this.totalReste.set(budgets.reduce((sum, b) => sum + b.reste, 0));
  }

  // ══════════════════════════════════════════════════════════════
  // GRAPHIQUE
  // ══════════════════════════════════════════════════════════════

  private createBudgetChart(): void {
    const canvas = document.getElementById('budgetChart') as HTMLCanvasElement;
    if (!canvas) return;

    this.budgetChart?.destroy();

    const data = this.filteredData().slice(0, 10);

    this.budgetChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: data.map(d => d.title.length > 25 ? d.title.substring(0, 25) + '...' : d.title),
        datasets: [
          {
            label: 'Budget Prévu',
            data: data.map(d => d.budgetPrevu),
            backgroundColor: 'rgba(147, 51, 234, 0.8)',
            borderColor: '#9333EA',
            borderWidth: 2,
            borderRadius: 8
          },
          {
            label: 'Dépensé',
            data: data.map(d => d.depenseActuelle),
            backgroundColor: 'rgba(249, 115, 22, 0.8)',
            borderColor: '#F97316',
            borderWidth: 2,
            borderRadius: 8
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: {
              font: { size: 13, weight: 'bold' },
              padding: 15,
              usePointStyle: true
            }
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const value = context.raw as number;
                return `${context.dataset.label}: ${value.toLocaleString('fr-FR')} FCFA`;
              }
            },
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            padding: 12,
            titleFont: { size: 14, weight: 'bold' },
            bodyFont: { size: 13 }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (value) => `${value.toLocaleString('fr-FR')} F`,
              font: { size: 11 }
            },
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            }
          },
          x: {
            ticks: {
              maxRotation: 45,
              minRotation: 45,
              font: { size: 11 }
            },
            grid: {
              display: false
            }
          }
        }
      }
    });
  }

  // ══════════════════════════════════════════════════════════════
  // FILTRES
  // ══════════════════════════════════════════════════════════════

  // ✅ MODIFICATION DES FILTRES - Réinitialiser la page
  applyFilters(): void {
    this.currentPage.set(0);  // Retour à la première page
    setTimeout(() => this.createBudgetChart(), 50);
  }

  resetFilters(): void {
    this.searchTerm.set('');
    this.statusFilter.set('');
    this.budgetMin.set(null);
    this.budgetMax.set(null);
    this.currentPage.set(0);  // Retour à la première page
    setTimeout(() => this.createBudgetChart(), 50);
  }

  clearSearch(): void {
    this.searchTerm.set('');
  }

  sortData(): void {
    const data = [...this.budgetData()];
    const sortKey = this.sortBy();

    data.sort((a, b) => {
      const aVal = a[sortKey as keyof BudgetSimple];
      const bVal = b[sortKey as keyof BudgetSimple];

      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return aVal.localeCompare(bVal);
      }
      return (aVal as number) - (bVal as number);
    });

    this.budgetData.set(data);
  }

  // ══════════════════════════════════════════════════════════════
  // ACTIONS
  // ══════════════════════════════════════════════════════════════

  viewDetails(budget: BudgetSimple): void {
    console.log('Détails:', budget);
    this.showNotification(`Détails de "${budget.title}"`, 'info');
  }

  editBudget(budget: BudgetSimple): void {
    console.log('Modifier:', budget);
    this.showNotification(`Modifier "${budget.title}"`, 'info');
  }

  exportCSV(): void {
    const headers = ['Sondage', 'Statut', 'Budget Prévu', 'Dépensé', 'Reste', 'Utilisation (%)'];
    const rows = this.filteredData().map(b => [
      `"${b.title}"`,
      b.status,
      b.budgetPrevu,
      b.depenseActuelle,
      b.reste,
      b.pourcentageUtilise.toFixed(1)
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `budgets_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    this.showNotification('Export CSV réussi', 'success');
  }

  exportPDF(): void {
    this.showNotification('Export PDF à implémenter', 'info');
  }

  exportExcel(): void {
    this.showNotification('Export Excel à implémenter', 'info');
  }

  exportSingleCSV(budget: BudgetSimple): void {
    this.showNotification(`Export de "${budget.title}"`, 'info');
  }

  // ══════════════════════════════════════════════════════════════
  // HELPERS
  // ══════════════════════════════════════════════════════════════

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      'active': 'Actif',
      'completed': 'Terminé',
      'paused': 'Suspendu',
      'draft': 'Brouillon'
    };
    return labels[status] || status;
  }

  getStatusIcon(status: string): string {
    const icons: Record<string, string> = {
      'active': 'play_circle',
      'completed': 'check_circle',
      'paused': 'pause_circle',
      'draft': 'edit'
    };
    return icons[status] || 'help';
  }

  getProgressColor(pourcentage: number): 'primary' | 'accent' | 'warn' {
    if (pourcentage >= 90) return 'warn';
    if (pourcentage >= 70) return 'accent';
    return 'primary';
  }

  formatCurrency(value: number): string {
    return `${value.toLocaleString('fr-FR')} FCFA`;
  }

  private showNotification(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 4000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: [`snack-${type}`]
    });
  }
}
