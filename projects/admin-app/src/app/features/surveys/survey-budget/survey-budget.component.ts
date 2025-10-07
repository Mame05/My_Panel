// ================================================================
// SURVEY BUDGET COMPONENT - AFRIK SURVEY V2
// Gestion des budgets et coûts des sondages
// ================================================================
// Fichier: survey-budget.component.ts

import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatMenuModule } from '@angular/material/menu';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatDividerModule } from '@angular/material/divider';
import { Subject, takeUntil, debounceTime } from 'rxjs';
import { Chart, ChartConfiguration, registerables } from 'chart.js';

// Import du service
import {
  SurveysService,
  Survey
} from 'shared-services';
import {MatProgressSpinner} from '@angular/material/progress-spinner';

Chart.register(...registerables);

// NOTE IMPORTANTE : 1 point = 1 FCFA
const POINT_TO_FCFA_RATE = 1;

interface BudgetData {
  surveyId: number;
  title: string;
  status: string;
  category: string;
  pointsPerResponse: number;
  maxParticipants: number;
  currentParticipants: number;
  completedParticipants: number;

  // Coûts
  budgetTotal: number; // En FCFA
  depenseActuelle: number; // En FCFA
  depenseProjetee: number; // En FCFA
  coutParReponse: number; // En FCFA

  // Métriques
  tauxUtilisation: number; // Pourcentage du budget utilisé
  roi: number; // Return on Investment
  efficacite: number; // Score d'efficacité
}

interface BudgetStats {
  totalBudget: number;
  totalDepense: number;
  totalEconomise: number;
  moyenneCoutParReponse: number;
  sondagesEnCours: number;
  sondagesTermines: number;
  projectionMensuelle: number;
  alertesActives: number;
}

@Component({
  selector: 'app-survey-budget',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatProgressBarModule,
    MatChipsModule,
    MatTooltipModule,
    MatSnackBarModule,
    MatMenuModule,
    MatExpansionModule,
    MatDividerModule,
    MatProgressSpinner
  ],
  templateUrl: './survey-budget.component.html',
  styleUrls: ['./survey-budget.component.scss']
})
export class SurveyBudgetComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private surveysService = inject(SurveysService);
  private snackBar = inject(MatSnackBar);
  private destroy$ = new Subject<void>();

  // État
  budgetData = signal<BudgetData[]>([]);
  budgetStats = signal<BudgetStats>({
    totalBudget: 0,
    totalDepense: 0,
    totalEconomise: 0,
    moyenneCoutParReponse: 0,
    sondagesEnCours: 0,
    sondagesTermines: 0,
    projectionMensuelle: 0,
    alertesActives: 0
  });
  isLoading = signal(false);
  currentPage = signal(1);
  pageSize = signal(10);
  totalItems = signal(0);

  // Graphiques
  private budgetChart: Chart | null = null;
  private roiChart: Chart | null = null;
  private evolutionChart: Chart | null = null;
  private categoriesChart: Chart | null = null;

  // Formulaire de filtres
  filterForm: FormGroup = this.fb.group({
    search: [''],
    status: [''],
    category: [''],
    budgetMin: [null],
    budgetMax: [null],
    dateFrom: [null],
    dateTo: [null],
    alertsOnly: [false]
  });

  // Colonnes du tableau
  displayedColumns: string[] = [
    'title',
    'status',
    'category',
    'budget',
    'depense',
    'progress',
    'coutParReponse',
    'roi',
    'actions'
  ];

  // Computed
  hasData = computed(() => this.budgetData().length > 0);
  totalBudget = computed(() => this.budgetStats().totalBudget);
  totalDepense = computed(() => this.budgetStats().totalDepense);

  // Alertes
  alertes = computed(() => {
    return this.budgetData().filter(b =>
      b.tauxUtilisation > 80 || // Plus de 80% du budget utilisé
      b.coutParReponse > b.pointsPerResponse * 1.5 // Coût par réponse anormalement élevé
    );
  });

  constructor() {
    // Écouter les changements de filtres
    this.filterForm.valueChanges
      .pipe(
        debounceTime(500),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        this.loadBudgetData();
      });
  }

  ngOnInit(): void {
    this.loadBudgetData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();

    // Détruire les charts
    this.budgetChart?.destroy();
    this.roiChart?.destroy();
    this.evolutionChart?.destroy();
    this.categoriesChart?.destroy();
  }

  // ================================================================
  // CHARGEMENT DES DONNÉES
  // ================================================================

  private async loadBudgetData(): Promise<void> {
    this.isLoading.set(true);

    try {
      const filters = this.filterForm.value;

      // Charger tous les sondages
      const response = await this.surveysService.getAllSurveys({
        page: this.currentPage(),
        limit: this.pageSize(),
        search: filters.search || undefined,
        status: filters.status || undefined,
        category_id: filters.category_id || undefined, // ✅ CORRECTION
      }).toPromise();

      if (response?.data) {
        // Transformer en données budget
        const budgetData = response.data.map(survey => this.calculateBudgetData(survey));

        // Appliquer les filtres supplémentaires
        let filtered = budgetData;

        if (filters.budgetMin) {
          filtered = filtered.filter(b => b.budgetTotal >= filters.budgetMin);
        }
        if (filters.budgetMax) {
          filtered = filtered.filter(b => b.budgetTotal <= filters.budgetMax);
        }
        if (filters.alertsOnly) {
          filtered = filtered.filter(b => b.tauxUtilisation > 80);
        }

        this.budgetData.set(filtered);
        this.totalItems.set(response.pagination.total);

        // Calculer les statistiques
        this.calculateStats(filtered);

        // Mettre à jour les graphiques
        this.updateCharts();
      }
    } catch (error) {
      console.error('Erreur chargement budget:', error);
      this.showNotification('Erreur lors du chargement des données budget', 'error');
    } finally {
      this.isLoading.set(false);
    }
  }

  private calculateBudgetData(survey: Survey): BudgetData {
    const pointsPerResponse = survey.points_reward || 0;
    const maxParticipants = survey.max_participants || 1000;
    const currentParticipants = survey.current_participants || 0;
    const completedParticipants = survey.completed_participants || 0;

    // Calculs en FCFA (1 point = 1 FCFA)
    const budgetTotal = pointsPerResponse * maxParticipants * POINT_TO_FCFA_RATE;
    const depenseActuelle = pointsPerResponse * completedParticipants * POINT_TO_FCFA_RATE;
    const depenseProjetee = pointsPerResponse * currentParticipants * POINT_TO_FCFA_RATE;

    // Coût par réponse réelle (peut être plus élevé si beaucoup d'abandons)
    const coutParReponse = completedParticipants > 0
      ? depenseActuelle / completedParticipants
      : pointsPerResponse * POINT_TO_FCFA_RATE;

    // Taux d'utilisation du budget
    const tauxUtilisation = budgetTotal > 0
      ? (depenseActuelle / budgetTotal) * 100
      : 0;

    // ROI simplifié (basé sur le taux de complétion)
    const completionRate = survey.completion_rate || 0;
    const roi = completionRate > 0
      ? (completionRate / 100) * 100 // Pourcentage de ROI basé sur la complétion
      : 0;

    // Score d'efficacité (0-100)
    const efficacite = this.calculateEfficiencyScore(
      completionRate,
      coutParReponse,
      pointsPerResponse * POINT_TO_FCFA_RATE
    );

    return {
      surveyId: survey.id,
      title: survey.title,
      status: survey.status,
      category: survey.category?.name || 'Autre', // ✅ CORRECTION: extraire le nom
      pointsPerResponse,
      maxParticipants,
      currentParticipants,
      completedParticipants,
      budgetTotal,
      depenseActuelle,
      depenseProjetee,
      coutParReponse,
      tauxUtilisation,
      roi,
      efficacite
    };
  }

  private calculateEfficiencyScore(
    completionRate: number,
    coutReel: number,
    coutPrevu: number
  ): number {
    // Score basé sur le taux de complétion et l'écart de coût
    const completionScore = completionRate; // 0-100
    const costScore = coutPrevu > 0
      ? Math.max(0, 100 - ((coutReel - coutPrevu) / coutPrevu) * 100)
      : 50;

    return (completionScore * 0.7 + costScore * 0.3); // Pondération
  }

  private calculateStats(data: BudgetData[]): void {
    const stats: BudgetStats = {
      totalBudget: data.reduce((sum, b) => sum + b.budgetTotal, 0),
      totalDepense: data.reduce((sum, b) => sum + b.depenseActuelle, 0),
      totalEconomise: 0,
      moyenneCoutParReponse: 0,
      sondagesEnCours: data.filter(b => b.status === 'active').length,
      sondagesTermines: data.filter(b => b.status === 'completed').length,
      projectionMensuelle: 0,
      alertesActives: data.filter(b => b.tauxUtilisation > 80).length
    };

    // Économies réalisées
    stats.totalEconomise = stats.totalBudget - stats.totalDepense;

    // Coût moyen par réponse
    const totalResponses = data.reduce((sum, b) => sum + b.completedParticipants, 0);
    stats.moyenneCoutParReponse = totalResponses > 0
      ? stats.totalDepense / totalResponses
      : 0;

    // Projection mensuelle (basée sur les sondages actifs)
    const activeSurveys = data.filter(b => b.status === 'active');
    const dailyBurn = activeSurveys.reduce((sum, b) => {
      // Estimation : 10% des participants max par jour
      return sum + (b.pointsPerResponse * b.maxParticipants * 0.1);
    }, 0);
    stats.projectionMensuelle = dailyBurn * 30 * POINT_TO_FCFA_RATE;

    this.budgetStats.set(stats);
  }

  // ================================================================
  // GRAPHIQUES
  // ================================================================

  private updateCharts(): void {
    setTimeout(() => {
      this.createBudgetChart();
      this.createROIChart();
      this.createEvolutionChart();
      this.createCategoriesChart();
    }, 100);
  }

  private createBudgetChart(): void {
    const canvas = document.getElementById('budgetChart') as HTMLCanvasElement;
    if (!canvas) return;

    this.budgetChart?.destroy();

    const data = this.budgetData().slice(0, 10); // Top 10

    const chartData = {
      labels: data.map(d => d.title.substring(0, 20) + '...'),
      datasets: [
        {
          label: 'Budget Total',
          data: data.map(d => d.budgetTotal),
          backgroundColor: 'rgba(102, 126, 234, 0.5)',
          borderColor: '#667eea',
          borderWidth: 2
        },
        {
          label: 'Dépense Actuelle',
          data: data.map(d => d.depenseActuelle),
          backgroundColor: 'rgba(72, 187, 120, 0.5)',
          borderColor: '#48bb78',
          borderWidth: 2
        }
      ]
    };

    this.budgetChart = new Chart(canvas, {
      type: 'bar',
      data: chartData,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top'
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const value = context.raw as number;
                return `${context.dataset.label}: ${value.toLocaleString('fr-FR')} FCFA`;
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (value) => `${value.toLocaleString('fr-FR')} F`
            }
          }
        }
      }
    });
  }

  private createROIChart(): void {
    const canvas = document.getElementById('roiChart') as HTMLCanvasElement;
    if (!canvas) return;

    this.roiChart?.destroy();

    const data = this.budgetData()
      .sort((a, b) => b.roi - a.roi)
      .slice(0, 5); // Top 5 ROI

    const chartData = {
      labels: data.map(d => d.title.substring(0, 20) + '...'),
      datasets: [{
        label: 'ROI (%)',
        data: data.map(d => d.roi),
        backgroundColor: [
          '#48bb78',
          '#38a169',
          '#f6ad55',
          '#ed8936',
          '#fc8181'
        ],
        borderWidth: 0
      }]
    };

    this.roiChart = new Chart(canvas, {
      type: 'doughnut',
      data: chartData,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right'
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                return `ROI: ${(context.raw as number).toFixed(1)}%`;
              }
            }
          }
        }
      }
    });
  }

  private createEvolutionChart(): void {
    const canvas = document.getElementById('evolutionChart') as HTMLCanvasElement;
    if (!canvas) return;

    this.evolutionChart?.destroy();

    // Données simulées pour l'évolution (à remplacer par vraies données)
    const derniersMois = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin'];
    const depenses = [150000, 180000, 165000, 195000, 210000, 225000];
    const budgets = [200000, 200000, 200000, 250000, 250000, 250000];

    const chartData = {
      labels: derniersMois,
      datasets: [
        {
          label: 'Budget Alloué',
          data: budgets,
          borderColor: '#667eea',
          backgroundColor: 'rgba(102, 126, 234, 0.1)',
          tension: 0.4,
          fill: true
        },
        {
          label: 'Dépenses Réelles',
          data: depenses,
          borderColor: '#ff6b35',
          backgroundColor: 'rgba(255, 107, 53, 0.1)',
          tension: 0.4,
          fill: true
        }
      ]
    };

    this.evolutionChart = new Chart(canvas, {
      type: 'line',
      data: chartData,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top'
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const value = context.raw as number;
                return `${context.dataset.label}: ${value.toLocaleString('fr-FR')} FCFA`;
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (value) => `${value.toLocaleString('fr-FR')} F`
            }
          }
        }
      }
    });
  }

  private createCategoriesChart(): void {
    const canvas = document.getElementById('categoriesChart') as HTMLCanvasElement;
    if (!canvas) return;

    this.categoriesChart?.destroy();

    // Grouper par catégorie
    const categories = new Map<string, number>();
    this.budgetData().forEach(b => {
      const current = categories.get(b.category) || 0;
      categories.set(b.category, current + b.depenseActuelle);
    });

    const chartData = {
      labels: Array.from(categories.keys()),
      datasets: [{
        label: 'Dépenses par Catégorie',
        data: Array.from(categories.values()),
        backgroundColor: [
          '#ff6b35',
          '#667eea',
          '#48bb78',
          '#f6ad55',
          '#9f7aea'
        ],
        borderWidth: 0
      }]
    };

    this.categoriesChart = new Chart(canvas, {
      type: 'pie',
      data: chartData,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom'
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const value = context.raw as number;
                const total = (context.dataset.data as number[]).reduce((a, b) => a + b, 0);
                const percentage = ((value / total) * 100).toFixed(1);
                return `${context.label}: ${value.toLocaleString('fr-FR')} FCFA (${percentage}%)`;
              }
            }
          }
        }
      }
    });
  }

  // ================================================================
  // ACTIONS
  // ================================================================

  onPageChange(event: PageEvent): void {
    this.currentPage.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadBudgetData();
  }

  onSortChange(sort: Sort): void {
    // Implémenter le tri si nécessaire
    console.log('Sort:', sort);
  }

  viewDetails(budget: BudgetData): void {
    // TODO: Ouvrir dialog avec détails
    console.log('Détails:', budget);
  }

  exportBudget(format: 'pdf' | 'excel' | 'csv' = 'csv'): void {
    const data = {
      stats: this.budgetStats(),
      budgets: this.budgetData(),
      exportDate: new Date().toISOString()
    };

    if (format === 'csv') {
      this.exportToCSV(data);
    } else {
      this.showNotification(`Export ${format.toUpperCase()} à implémenter`, 'info');
    }
  }

  private exportToCSV(data: any): void {
    const headers = [
      'Sondage',
      'Statut',
      'Catégorie',
      'Budget Total (FCFA)',
      'Dépense Actuelle (FCFA)',
      'Taux Utilisation (%)',
      'Coût/Réponse (FCFA)',
      'ROI (%)'
    ];

    const rows = data.budgets.map((b: BudgetData) => [
      b.title,
      b.status,
      b.category,
      b.budgetTotal,
      b.depenseActuelle,
      b.tauxUtilisation.toFixed(1),
      b.coutParReponse.toFixed(0),
      b.roi.toFixed(1)
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((r: any[]) => r.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `budget_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    this.showNotification('Export CSV réussi', 'success');
  }

  resetFilters(): void {
    this.filterForm.reset();
  }

  // ================================================================
  // HELPERS
  // ================================================================

  getStatusColor(status: string): string {
    const colors: any = {
      'active': 'primary',
      'completed': 'accent',
      'paused': 'warn',
      'draft': '',
      'archived': ''
    };
    return colors[status] || '';
  }

  getStatusLabel(status: string): string {
    const labels: any = {
      'active': 'Actif',
      'completed': 'Terminé',
      'paused': 'Suspendu',
      'draft': 'Brouillon',
      'archived': 'Archivé'
    };
    return labels[status] || status;
  }

  getEfficiencyColor(score: number): string {
    if (score >= 80) return 'success';
    if (score >= 60) return 'primary';
    if (score >= 40) return 'warn';
    return 'danger';
  }

  formatCurrency(value: number): string {
    return `${value.toLocaleString('fr-FR')} FCFA`;
  }

  private showNotification(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 4000,
      panelClass: [`snack-${type}`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }
}
