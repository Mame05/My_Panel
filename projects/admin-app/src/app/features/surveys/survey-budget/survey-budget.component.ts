// ================================================================
// SURVEY BUDGET COMPONENT - VERSION FINALE COMPLÈTE
// Toutes les méthodes nécessaires incluses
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
import { Subject, takeUntil, debounceTime } from 'rxjs';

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
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';

// Chart.js
import { Chart, registerables } from 'chart.js';

// Services
import {
  SurveysService,
  SurveyEnriched
} from 'shared-services';

Chart.register(...registerables);

// ================================================================
// INTERFACES
// ================================================================

interface BudgetEnriched {
  surveyId: number;
  title: string;
  status: string;
  estimatedEligibleCount: number;
  completedParticipants: number;
  pointsPerResponse: number;
  budgetPrevu: number;
  depenseActuelle: number;
  reste: number;
  pourcentageUtilise: number;
}

interface SurveyQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  sort?: string;
  order?: 'asc' | 'desc';
  cost_min?: number;
  cost_max?: number;
  [key: string]: any;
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
    MatPaginatorModule
  ],
  templateUrl: './survey-budget.component.html',
  styleUrls: ['./survey-budget.component.scss']
})
export class SurveyBudgetComponent implements OnInit, OnDestroy {

  private surveysService = inject(SurveysService);
  private snackBar = inject(MatSnackBar);
  private destroy$ = new Subject<void>();
  private filterSubject = new Subject<void>();

  // ══════════════════════════════════════════════════════════════
  // SIGNALS
  // ══════════════════════════════════════════════════════════════

  budgetData = signal<BudgetEnriched[]>([]);
  isLoading = signal(false);
  totalCount = signal(0);

  // Pagination
  currentPage = signal(0);
  pageSize = signal(10);

  // KPI globales
  budgetTotalPrevu = signal(0);
  totalDepense = signal(0);
  totalReste = signal(0);
  totalEligibleParticipants = signal(0);
  totalCompletedParticipants = signal(0);
  sondagesActifs = signal(0);

  // Filtres
  searchTerm = signal('');
  statusFilter = signal('');
  budgetMin = signal<number | null>(null);
  budgetMax = signal<number | null>(null);
  filtersExpanded = signal(false);
  sortBy = signal('title');
  sortOrder = signal<'asc' | 'desc'>('desc');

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

  // ══════════════════════════════════════════════════════════════
  // LIFECYCLE
  // ══════════════════════════════════════════════════════════════

  ngOnInit(): void {
    this.setupFilterDebounce();
    this.loadBudgets();
  }

  ngOnDestroy(): void {
    this.budgetChart?.destroy();
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ══════════════════════════════════════════════════════════════
  // SETUP
  // ══════════════════════════════════════════════════════════════

  private setupFilterDebounce(): void {
    this.filterSubject
      .pipe(
        debounceTime(300),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        this.currentPage.set(0);
        this.loadBudgets();
      });
  }

  // ══════════════════════════════════════════════════════════════
  // CHARGEMENT PRINCIPAL
  // ══════════════════════════════════════════════════════════════

  loadBudgets(): void {
    this.isLoading.set(true);

    const params: SurveyQueryParams = {
      page: this.currentPage() + 1,
      limit: this.pageSize(),
      sort: this.sortBy(),
      order: this.sortOrder()
    };

    if (this.searchTerm()) params.search = this.searchTerm();
    if (this.statusFilter()) params.status = this.statusFilter();
    if (this.budgetMin() !== null) params.cost_min = this.budgetMin()!;
    if (this.budgetMax() !== null) params.cost_max = this.budgetMax()!;

    this.surveysService.getEnrichedSurveys(params as any)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          console.log('✅ Réponse brute du backend:', response);
          console.log('🔍 STRUCTURE RÉPONSE BACKEND:');
          console.log('📊 response.summary existe?', !!response?.summary);
          console.log('📊 response.summary contenu:', response?.summary);
          console.log('📊 response.data.length:', response?.data?.length);
          console.log('📊 response.pagination.total:', response?.pagination?.total);

          try {
            const budgets = this.convertResponseToBudgets(response);
            this.budgetData.set(budgets);
            this.updateTotalCount(response);
            this.updateKPIFromResponse(response, budgets);

            setTimeout(() => this.createBudgetChart(), 100);
            this.showNotification(`${this.totalCount()} sondage(s) chargé(s)`, 'success');
          } catch (error) {
            console.error('❌ Erreur traitement:', error);
            this.showNotification('Erreur lors du traitement des données', 'error');
          }
        },
        error: (error) => {
          console.error('❌ Erreur HTTP:', error);
          this.showNotification(this.extractErrorMessage(error), 'error');
          this.budgetData.set([]);
          this.totalCount.set(0);
          this.resetKPI();
        },
        complete: () => {
          this.isLoading.set(false);
        }
      });
  }

  // ══════════════════════════════════════════════════════════════
  // CONVERSION DES DONNÉES
  // ══════════════════════════════════════════════════════════════

  private convertResponseToBudgets(response: any): BudgetEnriched[] {
    const surveys = response?.data || response?.surveys || response || [];

    if (!Array.isArray(surveys)) {
      console.warn('⚠️ Les données ne sont pas un tableau:', surveys);
      return [];
    }

    return surveys.map((survey: any) => this.convertSurveyToBudget(survey));
  }

  private convertSurveyToBudget(survey: any): BudgetEnriched {
    return {
      surveyId: survey.id || 0,
      title: survey.title || 'Sans titre',
      status: survey.status || 'draft',
      estimatedEligibleCount: survey.estimated_eligible_count || 0,
      completedParticipants: survey.completed_participants || 0,
      pointsPerResponse: survey.points_reward || 0,
      budgetPrevu: survey.budget_realistic_max || 0,
      depenseActuelle: survey.budget_spent || 0,
      reste: (survey.budget_realistic_max || 0) - (survey.budget_spent || 0),
      pourcentageUtilise: survey.budget_usage_rate || 0
    };
  }

  // ══════════════════════════════════════════════════════════════
  // MISE À JOUR DES TOTAUX ET KPI
  // ══════════════════════════════════════════════════════════════

  private updateTotalCount(response: any): void {
    const total = response?.pagination?.total ||
      response?.total ||
      response?.data?.length ||
      0;

    this.totalCount.set(total);
  }

  /**
   * ✅ Met à jour les KPI depuis la réponse backend
   */
  private updateKPIFromResponse(response: any, budgets: BudgetEnriched[]): void {
    const summary = response?.summary;

    if (summary && this.isValidSummary(summary)) {
      console.log('✅ Utilisation du summary backend');
      this.setKPIFromSummary(summary);
    } else {
      console.warn('⚠️ Pas de summary valide, calcul local');
      this.calculateKPIFromBudgets(budgets);
    }
  }

  /**
   * ✅ Vérifie si le summary est valide
   */
  private isValidSummary(summary: any): boolean {
    return summary &&
      typeof summary === 'object' &&
      (summary.total_budget_realistic !== undefined ||
        summary.total_surveys !== undefined);
  }

  /**
   * ✅ MÉTHODE PRINCIPALE - Définit les KPI depuis le summary backend
   */
  private setKPIFromSummary(summary: any): void {
    // Budget
    this.budgetTotalPrevu.set(summary.total_budget_realistic || 0);
    this.totalDepense.set(summary.total_budget_spent || 0);
    this.totalReste.set(
      (summary.total_budget_realistic || 0) - (summary.total_budget_spent || 0)
    );

    // ✅ Participants - Support de plusieurs noms possibles
    this.totalEligibleParticipants.set(
      summary.total_eligible_participants ||  // Nom préféré
      summary.total_eligible ||               // Ancien nom
      0
    );

    this.totalCompletedParticipants.set(
      summary.total_completed_participants || // Nom préféré
      summary.total_participants ||           // Peut-être tous les participants
      0
    );

    // Sondages actifs
    this.sondagesActifs.set(
      summary.active_surveys_count ||
      summary.active_surveys ||
      summary.total_surveys ||
      0
    );

    console.log('✅ KPI depuis summary:', {
      budgetPrevu: this.budgetTotalPrevu(),
      depense: this.totalDepense(),
      participants: this.totalEligibleParticipants()
    });
  }

  /**
   * ✅ Calcule les KPI depuis les budgets (fallback)
   */
  private calculateKPIFromBudgets(budgets: BudgetEnriched[]): void {
    const totalBudget = budgets.reduce((sum, b) => sum + b.budgetPrevu, 0);
    const totalSpent = budgets.reduce((sum, b) => sum + b.depenseActuelle, 0);
    const totalEligible = budgets.reduce((sum, b) => sum + b.estimatedEligibleCount, 0);
    const totalCompleted = budgets.reduce((sum, b) => sum + b.completedParticipants, 0);
    const activeCount = budgets.filter(b => b.status === 'active').length;

    this.budgetTotalPrevu.set(totalBudget);
    this.totalDepense.set(totalSpent);
    this.totalReste.set(totalBudget - totalSpent);
    this.totalEligibleParticipants.set(totalEligible);
    this.totalCompletedParticipants.set(totalCompleted);
    this.sondagesActifs.set(activeCount);

    console.log('⚠️ KPI calculées localement (page actuelle):', {
      budget: totalBudget,
      depense: totalSpent,
      eligible: totalEligible
    });
  }

  /**
   * ✅ Réinitialise les KPI à zéro
   */
  private resetKPI(): void {
    this.budgetTotalPrevu.set(0);
    this.totalDepense.set(0);
    this.totalReste.set(0);
    this.totalEligibleParticipants.set(0);
    this.totalCompletedParticipants.set(0);
    this.sondagesActifs.set(0);
  }

  // ══════════════════════════════════════════════════════════════
  // GRAPHIQUE
  // ══════════════════════════════════════════════════════════════

  private createBudgetChart(): void {
    const canvas = document.getElementById('budgetChart') as HTMLCanvasElement;
    if (!canvas) {
      console.warn('⚠️ Canvas budgetChart introuvable');
      return;
    }

    this.budgetChart?.destroy();

    const data = this.budgetData().slice(0, 10);

    if (data.length === 0) {
      console.warn('⚠️ Aucune donnée pour le graphique');
      return;
    }

    this.budgetChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: data.map(d => d.title.length > 25 ? d.title.substring(0, 25) + '...' : d.title),
        datasets: [
          {
            label: 'Budget Prévu (FCFA)',
            data: data.map(d => d.budgetPrevu),
            backgroundColor: 'rgba(249, 115, 22, 0.8)',
            borderColor: '#f97316',
            borderWidth: 2,
            borderRadius: 8
          },
          {
            label: 'Dépensé (FCFA)',
            data: data.map(d => d.depenseActuelle),
            backgroundColor: 'rgba(245, 158, 11, 0.8)',
            borderColor: '#f59e0b',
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
              usePointStyle: true,
              color: '#404040'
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
              font: { size: 11 },
              color: '#737373'
            },
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            }
          },
          x: {
            ticks: {
              maxRotation: 45,
              minRotation: 45,
              font: { size: 11 },
              color: '#737373'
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

  applyFilters(): void {
    this.filterSubject.next();
  }

  resetFilters(): void {
    this.searchTerm.set('');
    this.statusFilter.set('');
    this.budgetMin.set(null);
    this.budgetMax.set(null);
    this.currentPage.set(0);
    this.loadBudgets();
  }

  clearSearch(): void {
    this.searchTerm.set('');
    this.applyFilters();
  }

  sortData(): void {
    this.loadBudgets();
  }

  // ══════════════════════════════════════════════════════════════
  // PAGINATION
  // ══════════════════════════════════════════════════════════════

  onPageChange(event: PageEvent): void {
    this.currentPage.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadBudgets();
  }

  getDisplayRange(): string {
    const total = this.totalCount();
    if (total === 0) return '0';

    const start = this.currentPage() * this.pageSize() + 1;
    const end = Math.min((this.currentPage() + 1) * this.pageSize(), total);

    return `${start}-${end}`;
  }

  // ══════════════════════════════════════════════════════════════
  // ACTIONS
  // ══════════════════════════════════════════════════════════════

  viewDetails(budget: BudgetEnriched): void {
    console.log('📊 Détails:', budget);
    this.showNotification(`Détails de "${budget.title}"`, 'info');
  }

  editBudget(budget: BudgetEnriched): void {
    console.log('✏️ Modifier:', budget);
    this.showNotification(`Modifier "${budget.title}"`, 'info');
  }

  exportCSV(): void {
    this.showNotification('Export CSV en cours...', 'info');

    const headers = [
      'Sondage',
      'Statut',
      'Cible Éligible',
      'Complétés',
      'Budget Prévu (FCFA)',
      'Dépensé (FCFA)',
      'Reste (FCFA)',
      'Utilisation (%)',
      'Points/Réponse'
    ];

    const rows = this.budgetData().map(b => [
      `"${b.title.replace(/"/g, '""')}"`,
      b.status,
      b.estimatedEligibleCount,
      b.completedParticipants,
      b.budgetPrevu,
      b.depenseActuelle,
      b.reste,
      b.pourcentageUtilise.toFixed(1),
      b.pointsPerResponse
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset-utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `afrik-survey-budgets-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    this.showNotification(`✅ ${rows.length} sondage(s) exporté(s)`, 'success');
  }

  exportPDF(): void {
    this.showNotification('📄 Export PDF - À implémenter', 'info');
  }

  exportExcel(): void {
    this.showNotification('📊 Export Excel - À implémenter', 'info');
  }

  exportSingleCSV(budget: BudgetEnriched): void {
    this.showNotification(`📥 Export de "${budget.title}"`, 'info');
  }

  // ══════════════════════════════════════════════════════════════
  // HELPERS
  // ══════════════════════════════════════════════════════════════

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      'active': 'Actif',
      'completed': 'Terminé',
      'paused': 'Suspendu',
      'draft': 'Brouillon',
      'archived': 'Archivé'
    };
    return labels[status] || status;
  }

  getStatusIcon(status: string): string {
    const icons: Record<string, string> = {
      'active': 'play_circle',
      'completed': 'check_circle',
      'paused': 'pause_circle',
      'draft': 'edit',
      'archived': 'archive'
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

  formatNumber(value: number): string {
    return new Intl.NumberFormat('fr-FR').format(value);
  }

  private extractErrorMessage(error: any): string {
    if (error.error?.message) {
      if (Array.isArray(error.error.message)) {
        return error.error.message.join(', ');
      }
      return error.error.message;
    }

    if (error.message) {
      return error.message;
    }

    return 'Erreur lors du chargement des budgets';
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
