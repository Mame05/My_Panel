// ================================================================
// SURVEYS LIST COMPONENT - AFRIK SURVEY V2 ULTRA MODERNE
// Version avec chargement dynamique des catégories
// ================================================================

import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { trigger, transition, style, animate } from '@angular/animations';

// ✅ Material Imports complets
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatDividerModule } from '@angular/material/divider';
import { MatRippleModule } from '@angular/material/core';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatChipsModule } from '@angular/material/chips';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatExpansionModule } from '@angular/material/expansion';

// ✅ Services & Models
import {
  Survey,
  SurveyQueryParams,
  SurveysResponse,
  SurveysService,
  SurveyStats,
  BulkSurveyActionDto,
  SurveyEnriched,
  EnrichedSurveysResponse
} from 'shared-services';

// ✅ AJOUT : Import du service de données de référence
import { ReferenceDataService, Category } from 'shared-services';

import { MatDialog } from '@angular/material/dialog';
import { PanelistMatrixExportDialogComponent } from '../components/panelist-matrix-export-dialog/panelist-matrix-export-dialog.component';


@Component({
  selector: 'admin-surveys-panel-survey-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatCardModule,
    MatBadgeModule,
    MatTooltipModule,
    MatDividerModule,
    MatRippleModule,
    MatProgressBarModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatButtonToggleModule,
    MatSnackBarModule,
    MatExpansionModule
  ],
  templateUrl: './surveys-list.component.html',
  styleUrls: ['./surveys-list.component.scss'],
  animations: [
    trigger('slideUp', [
      transition(':enter', [
        style({ transform: 'translateY(100%)' }),
        animate('300ms ease-out', style({ transform: 'translateY(0%)' }))
      ])
    ])
  ]
})
export class SurveysListComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  protected surveysService = inject(SurveysService);
  protected referenceDataService = inject(ReferenceDataService); // ✅ AJOUT
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  // ✅ Signals
  surveys = signal<SurveyEnriched[]>([]);
  summary = signal<any>(null);
  stats = signal<SurveyStats | null>(null);
  isLoading = signal(false);
  totalCount = signal(0);
  currentPage = signal(1);
  pageSize = signal(20);

  // ✅ NOUVEAU : Signal pour les catégories chargées depuis l'API
  categoriesLoaded = signal<Category[]>([]);

  private dialog = inject(MatDialog);

  // ✅ View mode ('table' ou 'grid')
  viewMode: 'table' | 'grid' = 'table';

  // ✅ Filtres complets
  searchTerm = '';
  filters = {
    // Filtres existants
    status: '',
    category: null as number | null,
    creator: '',
    dateFrom: null as Date | null,
    dateTo: null as Date | null,

    // ✅ FILTRES AVANCÉS
    // 1. Filtres de participation
    participantsMin: null as number | null,
    participantsMax: null as number | null,
    completionRateMin: null as number | null,
    completionRateMax: null as number | null,

    // 2. Filtres de coût (1 point = 1 FCFA)
    costMin: null as number | null,
    costMax: null as number | null,
    budgetUsageMin: null as number | null,
    budgetUsageMax: null as number | null,

    // 3. Filtres de récompenses
    pointsMin: null as number | null,
    pointsMax: null as number | null,
    xpMin: null as number | null,
    xpMax: null as number | null,

    // 4. Filtres temporels
    durationMin: null as number | null,
    durationMax: null as number | null,
    expiringDays: null as number | null,
    hasExpiration: null as boolean | null,

    // 5. Filtres d'engagement
    likesMin: null as number | null,
    commentsMin: null as number | null,
    engagementMin: null as number | null,

    // 6. Filtres de qualité
    avgQualityScoreMin: null as number | null,
    hasValidationIssues: null as boolean | null,

    // 7. Filtres spéciaux
    onlyMyCreated: false,
    hasTargeting: null as boolean | null,
    priority: '' as 'high' | 'medium' | 'low' | '',
    tags: [] as string[],
  };

  // ✅ Configuration des colonnes
  availableColumns = [
    { key: 'select', label: 'Sélection', visible: true, required: false },
    { key: 'title', label: 'Sondage', visible: true, required: true },
    { key: 'status', label: 'Statut', visible: true, required: false },
    { key: 'category', label: 'Catégorie', visible: true, required: false },
    { key: 'creator', label: 'Créateur', visible: true, required: false },
    { key: 'participants', label: 'Participants', visible: true, required: false },
    { key: 'completion_rate', label: 'Taux completion', visible: true, required: false },
    { key: 'duration', label: 'Durée estimée', visible: true, required: false },
    { key: 'social', label: 'Engagement', visible: true, required: false },
    { key: 'points', label: 'Points', visible: false, required: false },
    { key: 'cost', label: 'Coût total (FCFA)', visible: true, required: false },
    { key: 'expires_at', label: 'Expiration', visible: true, required: false },
    { key: 'created_at', label: 'Création', visible: false, required: false },
    { key: 'actions', label: 'Actions', visible: true, required: true }
  ];

  // ✅ Options pour les filtres (statuts fixes)
  statusOptions = [
    { value: '', label: 'Tous les statuts' },
    { value: 'draft', label: 'Brouillon' },
    { value: 'active', label: 'Actif' },
    { value: 'paused', label: 'Suspendu' },
    { value: 'completed', label: 'Terminé' },
    { value: 'archived', label: 'Archivé' }
  ];

  // ✅ NOUVEAU : Options de catégories dynamiques
  categoryOptions = computed(() => {
    const categories = this.categoriesLoaded();
    const options: { value: number | null; label: string; icon: string }[] = [
      { value: null, label: 'Toutes les catégories', icon: '' }  // ✅ null au lieu de ''
    ];

    categories.forEach(cat => {
      if (cat.is_active) {
        options.push({
          value: cat.id,        // ✅ Utiliser l'ID (number)
          label: cat.name,
          icon: cat.icon || ''
        });
      }
    });

    return options;
  });

  priorityOptions = [
    { value: '', label: 'Toutes priorités' },
    { value: 'high', label: 'Haute priorité (80+)' },
    { value: 'medium', label: 'Priorité moyenne (40-79)' },
    { value: 'low', label: 'Basse priorité (<40)' }
  ];

  durationOptions = [
    { value: null, label: 'Toutes durées' },
    { value: 5, label: 'Rapide (< 5 min)' },
    { value: 10, label: 'Court (5-10 min)' },
    { value: 20, label: 'Moyen (10-20 min)' },
    { value: 30, label: 'Long (> 20 min)' }
  ];

  expirationOptions = [
    { value: null, label: 'Tous' },
    { value: 1, label: 'Expire aujourd\'hui' },
    { value: 3, label: 'Expire dans 3 jours' },
    { value: 7, label: 'Expire cette semaine' },
    { value: 30, label: 'Expire ce mois' },
    { value: -1, label: 'Déjà expiré' }
  ];

  engagementLevels = [
    { value: null, label: 'Tous niveaux' },
    { value: 0, label: 'Pas d\'engagement' },
    { value: 10, label: 'Faible (< 10)' },
    { value: 50, label: 'Moyen (10-50)' },
    { value: 100, label: 'Élevé (> 50)' }
  ];

  // ✅ Selection
  selection = {
    selected: [] as Survey[],
    hasValue: () => this.selection.selected.length > 0,
    clear: () => this.selection.selected = []
  };

  // ✅ Search subject pour debounce
  private searchSubject = new Subject<string>();

  ngOnInit(): void {
    this.loadCategories(); // ✅ CHARGER LES CATÉGORIES EN PREMIER
    this.loadData();
    this.loadStats();
    this.setupSearch();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private setupSearch(): void {
    this.searchSubject
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        this.currentPage.set(1);
        this.loadData();
      });
  }

  // ================================================================
  // ✅ NOUVEAU : CHARGEMENT DES CATÉGORIES DEPUIS L'API
  // ================================================================

  private loadCategories(): void {
    this.referenceDataService.getCategories()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (categories: Category[]) => {
          console.log('✅ Catégories chargées:', categories.length);
          this.categoriesLoaded.set(categories);
        },
        error: (error) => {
          console.error('❌ Erreur lors du chargement des catégories:', error);
          this.showNotification('Erreur lors du chargement des catégories', 'error');
        }
      });
  }

  // ================================================================
  // CHARGEMENT DES DONNÉES
  // ================================================================

  private loadData(): void {
    this.isLoading.set(true);

    const params: SurveyQueryParams = {
      page: this.currentPage(),
      limit: this.pageSize(),
      sort: 'created_at',
      order: 'desc'
    };

    // Recherche
    if (this.searchTerm?.trim()) {
      params.search = this.searchTerm.trim();
    }

    // Statut
    if (this.filters.status && this.filters.status !== '') {
      params.status = this.filters.status as 'draft' | 'active' | 'paused' | 'completed' | 'archived';
    }

    // ✅ CATÉGORIE - Utiliser category_id (number)
    if (this.filters.category !== null) {
      params.category_id = this.filters.category;
    }

    // Dates
    if (this.filters.dateFrom) {
      params.date_from = this.filters.dateFrom.toISOString().split('T')[0];
    }
    if (this.filters.dateTo) {
      params.date_to = this.filters.dateTo.toISOString().split('T')[0];
    }

    // Filtres avancés
    const advancedParams = this.getAdvancedFilterParams();
    Object.assign(params, advancedParams);

    console.log('📤 Params envoyés à l\'API:', params);

    this.surveysService.getEnrichedSurveys(params)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: EnrichedSurveysResponse) => {
          console.log('📊 Réponse reçue:', response.data?.length, 'sondages');
          this.surveys.set(response.data || []);
          this.totalCount.set(response.pagination?.total || 0);
          this.summary.set(response.summary);
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('❌ Erreur lors du chargement:', error);
          this.surveys.set([]);
          this.isLoading.set(false);
          this.showNotification('Erreur lors du chargement des sondages', 'error');
        }
      });
  }



  private loadDataWithFilters(additionalParams: any = {}): void {
    // Rediriger vers loadData() qui gère tous les filtres
    this.loadData();
  }

  private loadStats(): void {
    this.surveysService.getSurveyStats()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (stats: SurveyStats) => {
          this.stats.set(stats);
        },
        error: (error) => {
          console.error('Erreur lors du chargement des stats:', error);
        }
      });
  }

  // ================================================================
  // MÉTHODES DE RECHERCHE ET FILTRAGE
  // ================================================================

  onSearchChange(term: string): void {
    this.searchTerm = term;
    this.searchSubject.next(term);
  }

  onFilterChange(): void {
    console.log('🔍 Filtres appliqués:', {
      status: this.filters.status,
      category: this.filters.category,
      dateFrom: this.filters.dateFrom,
      dateTo: this.filters.dateTo
    });

    this.currentPage.set(1);
    this.loadData();
  }

  onPageChange(event: PageEvent): void {
    this.currentPage.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadData();
  }

  refreshData(): void {
    this.loadCategories(); // ✅ Recharger aussi les catégories
    this.loadData();
    this.loadStats();
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.onSearchChange('');
  }

  applyAdvancedFilters(): void {
    console.log('🔧 Filtres avancés appliqués');
    this.currentPage.set(1);
    this.loadData(); // ✅ Utilise loadData() au lieu de loadDataWithFilters()
  }


  private getBasicFilterParams(): any {
    const params: any = {};

    if (this.filters.status) params.status = this.filters.status;
    if (this.filters.category) params.category = this.filters.category;
    if (this.filters.creator) params.creator_id = this.filters.creator;
    if (this.filters.dateFrom) params.date_from = this.filters.dateFrom.toISOString();
    if (this.filters.dateTo) params.date_to = this.filters.dateTo.toISOString();

    return params;
  }

  private getAdvancedFilterParams(): any {
    const params: any = {};

    if (this.filters.participantsMin !== null) params.participants_min = this.filters.participantsMin;
    if (this.filters.participantsMax !== null) params.participants_max = this.filters.participantsMax;
    if (this.filters.completionRateMin !== null) params.completion_rate_min = this.filters.completionRateMin;

    if (this.filters.costMin !== null || this.filters.costMax !== null) {
      params.cost_filter = {
        min: this.filters.costMin,
        max: this.filters.costMax
      };
    }

    if (this.filters.pointsMin !== null) params.points_min = this.filters.pointsMin;
    if (this.filters.pointsMax !== null) params.points_max = this.filters.pointsMax;
    if (this.filters.xpMin !== null) params.xp_min = this.filters.xpMin;

    if (this.filters.durationMin !== null) params.duration_min = this.filters.durationMin;
    if (this.filters.durationMax !== null) params.duration_max = this.filters.durationMax;

    if (this.filters.expiringDays !== null) {
      if (this.filters.expiringDays === -1) {
        params.expired = true;
      } else {
        params.expiring_days = this.filters.expiringDays;
      }
    }
    if (this.filters.hasExpiration !== null) params.has_expiration = this.filters.hasExpiration;

    if (this.filters.likesMin !== null) params.likes_min = this.filters.likesMin;
    if (this.filters.commentsMin !== null) params.comments_min = this.filters.commentsMin;

    if (this.filters.avgQualityScoreMin !== null) params.quality_score_min = this.filters.avgQualityScoreMin;

    if (this.filters.onlyMyCreated) params.my_surveys = true;
    if (this.filters.hasTargeting !== null) params.has_targeting = this.filters.hasTargeting;
    if (this.filters.priority) params.priority = this.filters.priority;
    if (this.filters.tags.length > 0) params.tags = this.filters.tags;

    return params;
  }

  applyFilterPreset(preset: string): void {
    this.resetFilters();

    switch(preset) {
      case 'high-engagement':
        this.filters.likesMin = 10;
        this.filters.commentsMin = 5;
        break;

      case 'low-cost':
        this.filters.costMax = 50000;
        this.filters.pointsMax = 50;
        break;

      case 'expiring-soon':
        this.filters.expiringDays = 7;
        this.filters.status = 'active';
        break;

      case 'high-completion':
        this.filters.completionRateMin = 80;
        this.filters.participantsMin = 10;
        break;

      case 'quick-surveys':
        this.filters.durationMax = 10;
        this.filters.status = 'active';
        break;

      case 'budget-efficient':
        this.filters.budgetUsageMin = 70;
        this.filters.budgetUsageMax = 90;
        this.filters.completionRateMin = 70;
        break;

      case 'need-attention':
        this.filters.status = 'active';
        this.filters.participantsMax = 10;
        this.filters.expiringDays = 7;
        break;
    }

    this.applyAdvancedFilters();
  }

  getActiveFiltersCount(): number {
    let count = 0;

    if (this.searchTerm) count++;
    if (this.filters.status) count++;
    if (this.filters.category !== null) count++;  // ✅ Vérifier !== null
    if (this.filters.creator) count++;
    if (this.filters.dateFrom || this.filters.dateTo) count++;

    if (this.filters.participantsMin !== null || this.filters.participantsMax !== null) count++;
    if (this.filters.completionRateMin !== null) count++;
    if (this.filters.costMin !== null || this.filters.costMax !== null) count++;
    if (this.filters.pointsMin !== null || this.filters.pointsMax !== null) count++;
    if (this.filters.xpMin !== null) count++;
    if (this.filters.durationMin !== null || this.filters.durationMax !== null) count++;
    if (this.filters.expiringDays !== null) count++;
    if (this.filters.hasExpiration !== null) count++;
    if (this.filters.likesMin !== null || this.filters.commentsMin !== null) count++;
    if (this.filters.avgQualityScoreMin !== null) count++;
    if (this.filters.onlyMyCreated) count++;
    if (this.filters.hasTargeting !== null) count++;
    if (this.filters.priority) count++;
    if (this.filters.tags.length > 0) count++;

    return count;
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.filters = {
      status: '',
      category: null as number | null,
      creator: '',
      dateFrom: null,
      dateTo: null,
      participantsMin: null,
      participantsMax: null,
      completionRateMin: null,
      completionRateMax: null,
      costMin: null,
      costMax: null,
      budgetUsageMin: null,
      budgetUsageMax: null,
      pointsMin: null,
      pointsMax: null,
      xpMin: null,
      xpMax: null,
      durationMin: null,
      durationMax: null,
      expiringDays: null,
      hasExpiration: null,
      likesMin: null,
      commentsMin: null,
      engagementMin: null,
      avgQualityScoreMin: null,
      hasValidationIssues: null,
      onlyMyCreated: false,
      hasTargeting: null,
      priority: '',
      tags: []
    };
    this.currentPage.set(1);
    this.loadData();
  }

  applyQuickFilter(type: string): void {
    this.resetFilters();

    switch(type) {
      case 'active':
        this.filters.status = 'active';
        break;
      case 'draft':
        this.filters.status = 'draft';
        break;
      case 'completed':
        this.filters.status = 'completed';
        break;
      case 'recent':
        const lastWeek = new Date();
        lastWeek.setDate(lastWeek.getDate() - 7);
        this.filters.dateFrom = lastWeek;
        break;
    }
    this.onFilterChange();
  }

  // ================================================================
  // MÉTHODES HELPER POUR LES STATS
  // ================================================================

  getGrowthPercentage(): number {
    const stats = this.stats();
    if (!stats || !stats.recent_activity) return 0;
    const total = stats.total_surveys || 0;
    const monthly = stats.recent_activity.surveys_created_month || 0;
    if (total === 0) return 0;
    return Math.round((monthly / total) * 100);
  }

  getActivePercentage(): number {
    const stats = this.stats();
    if (!stats || stats.total_surveys === 0) return 0;
    return (stats.active_surveys / stats.total_surveys) * 100;
  }

  getStatusCount(status: string): number {
    return this.surveys().filter(s => s.status === status).length;
  }

  getCompletionPercentage(): number {
    const stats = this.stats();
    if (!stats) return 0;
    return Math.round(stats.avg_completion_rate * 100);
  }

  // ✅ NOUVEAU : Pour la nouvelle carte "Budget Total Distribué"
  getTotalBudgetDistributed(): number {
    const stats = this.stats();
    return stats?.total_points_distributed || 0;
  }

  getTotalEligibleBudget(): number {
    const summary = this.summary();
    return summary?.total_budget_realistic || 0;
  }

  // ================================================================
  // GESTION DES COLONNES
  // ================================================================

  getVisibleColumns(): string[] {
    return this.availableColumns
      .filter(col => col.visible)
      .map(col => col.key);
  }

  isColumnVisible(columnKey: string): boolean {
    const column = this.availableColumns.find(col => col.key === columnKey);
    return column ? column.visible : false;
  }

  toggleColumnVisibility(columnKey: string): void {
    const column = this.availableColumns.find(col => col.key === columnKey);
    if (column && !column.required) {
      column.visible = !column.visible;
    }
  }

  // ================================================================
  // MÉTHODES DE SÉLECTION
  // ================================================================

  isAllSelected(): boolean {
    const numSelected = this.selection.selected.length;
    const numRows = this.surveys().length;
    return numSelected === numRows && numRows > 0;
  }

  masterToggle(): void {
    if (this.isAllSelected()) {
      this.selection.clear();
    } else {
      this.selection.selected = [...this.surveys()];
    }
  }

  isSelected(survey: Survey): boolean {
    return this.selection.selected.some(s => s.id === survey.id);
  }

  toggleSelection(survey: Survey): void {
    const index = this.selection.selected.findIndex(s => s.id === survey.id);
    if (index >= 0) {
      this.selection.selected.splice(index, 1);
    } else {
      this.selection.selected.push(survey);
    }
  }

  // ================================================================
  // ✅ MÉTHODES D'AFFICHAGE - CORRIGÉES POUR CATÉGORIES
  // ================================================================

  /**
   * 🏷️ Obtenir le label de la catégorie
   * Gère les objets Category de la DB
   */
  getCategoryLabel(category: number | string | Category | any): string {
    // Si c'est un objet Category
    if (typeof category === 'object' && category !== null) {
      return category.name || 'Non définie';
    }

    // ✅ Si c'est un ID (number), chercher dans les catégories
    if (typeof category === 'number') {
      const cat = this.categoriesLoaded().find(c => c.id === category);
      return cat?.name || `Catégorie #${category}`;
    }

    // Si c'est une string (clé)
    if (typeof category === 'string') {
      const cat = this.categoriesLoaded().find(c => c.key === category);
      return cat?.name || this.formatCategoryKey(category);
    }

    return 'Non définie';
  }

  /**
   * 🎨 Obtenir l'icône/emoji de la catégorie
   */
  getSurveyIcon(category: string | Category | any): string {
    // Si c'est un objet avec icon
    if (typeof category === 'object' && category !== null) {
      if (category.icon && category.icon !== 'category') {
        return category.icon; // Retourne l'emoji
      }
      if (category.key) {
        return this.getMaterialIconFromKey(category.key);
      }
    }

    // Si c'est une string
    if (typeof category === 'string') {
      return this.getMaterialIconFromKey(category);
    }

    return 'category';
  }

  /**
   * 🎨 Map des icônes Material Design par clé de catégorie
   */
  private getMaterialIconFromKey(key: string): string {
    const iconMap: Record<string, string> = {
      'automobile': 'directions_car',
      'sport': 'sports_soccer',
      'alimentation': 'restaurant',
      'entreprenariat': 'business_center',
      'societe': 'groups',
      'politique': 'how_to_vote',
      'transport': 'local_shipping',
      'internet': 'language',
      'telecommunications': 'cell_tower',
      'education': 'school',
      'jeux': 'sports_esports',
      'complement_de_profil': 'person',
      'sociologie': 'psychology',
      'voyage': 'flight',
      'histoire': 'history_edu',
      'audiovisuel': 'movie',
      'musique': 'music_note',
      'celebrations': 'celebration',
      'loisirs': 'beach_access',
      'finance': 'attach_money',
      'sante': 'local_hospital',
      'intelligence_artificielle': 'smart_toy',
      'panel': 'assessment',
      'divers': 'category',
      'travail_et_emploi': 'work',
      'emploi_des_jeunes_et_insertion_post_etudes': 'school',
      'reseaux_sociaux_medias_sociaux': 'share',
      'actualite_conflits_mondiaux': 'public',
      'avis_des_panelistes': 'rate_review',
      'environnement_et_developpement_durable': 'eco',
      'mode_de_vie_et_choix_de_societe': 'lifestyle',
      'tabous_assumes': 'lock_open',
      'activites_cheloues': 'nightlife',
      'sexualite': 'favorite',
      'socio_economique': 'trending_up',
      'sondages_fun': 'emoji_emotions',
      'analyse_statistiques_panel': 'analytics',
      'developpement_durable_environnement': 'park'
    };

    return iconMap[key] || 'category';
  }

  /**
   * 📝 Formater une clé en texte lisible
   */
  private formatCategoryKey(key: string): string {
    return key
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  getSurveyGradient(survey: Survey): string {
    const gradients = [
      'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
      'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
      'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
      'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
      'linear-gradient(135deg, #ec4899 0%, #be185d 100%)',
      'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
      'linear-gradient(135deg, #84cc16 0%, #65a30d 100%)'
    ];
    return gradients[survey.id % gradients.length];
  }

  getStatusBadge(status: string): any {
    return this.surveysService.getStatusBadge(status);
  }

  getStatusLabel(status: string): string {
    const option = this.statusOptions.find(s => s.value === status);
    return option?.label || status;
  }

  formatDuration(minutes: number | undefined): string {
    return this.surveysService.formatDuration(minutes);
  }

  formatCompletionRate(rate: number): string {
    return this.surveysService.formatCompletionRate(rate);
  }

  formatDate(dateString: string): string {
    try {
      return new Date(dateString).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'Date invalide';
    }
  }

  getParticipationProgress(survey: SurveyEnriched): number {
    return Math.min(100, survey.participation_rate || 0);
  }

  getCreatorInitials(survey: Survey): string {
    if (!survey.creator) return 'AN';
    const firstname = survey.creator.firstname?.[0] || '';
    const lastname = survey.creator.lastname?.[0] || '';
    return `${firstname}${lastname}`.toUpperCase() || 'AN';
  }

  getCreatorName(survey: Survey): string {
    if (!survey.creator) return 'Anonyme';
    return `${survey.creator.firstname || ''} ${survey.creator.lastname || ''}`.trim() || 'Anonyme';
  }

  getTotalCost(survey: SurveyEnriched): number {
    return survey.budget_spent || 0;
  }

  getMaxPotentialCost(survey: SurveyEnriched): number {
    return survey.budget_realistic_max || 0;
  }

  formatCost(amount: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XOF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  }

  getExpirationStatus(expiresAt: string | undefined): 'expired' | 'soon' | 'active' | null {
    if (!expiresAt) return null;

    const expirationDate = new Date(expiresAt);
    const now = new Date();
    const daysUntilExpiration = Math.floor((expirationDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (expirationDate < now) return 'expired';
    if (daysUntilExpiration <= 7) return 'soon';
    return 'active';
  }

  formatExpiration(expiresAt: string | undefined): string {
    if (!expiresAt) return 'Pas de limite';

    const expirationDate = new Date(expiresAt);
    const now = new Date();

    if (expirationDate < now) {
      return 'Expiré';
    }

    const daysUntilExpiration = Math.floor((expirationDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (daysUntilExpiration === 0) {
      return "Aujourd'hui";
    } else if (daysUntilExpiration === 1) {
      return "Demain";
    } else if (daysUntilExpiration <= 7) {
      return `${daysUntilExpiration} jours`;
    }

    return expirationDate.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  getSocialEngagement(survey: Survey): number {
    const likes = survey._count?.likes || 0;
    const comments = survey._count?.comments || 0;
    return likes + comments;
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    const wrapper = img.closest('.survey-image-wrapper, .survey-card-image-wrapper');
    if (wrapper) {
      wrapper.classList.add('image-error');
    }
  }

  getBudgetStatus(survey: SurveyEnriched): 'low' | 'medium' | 'high' | 'critical' {
    const rate = survey.budget_usage_rate || 0;
    if (rate < 50) return 'low';
    if (rate < 70) return 'medium';
    if (rate < 90) return 'high';
    return 'critical';
  }

  getPerformanceStatusClass(survey: SurveyEnriched): string {
    const status = survey.performance_status || 'good';
    const classMap: Record<string, string> = {
      'excellent': 'status-excellent',
      'good': 'status-good',
      'needs-attention': 'status-warning',
      'critical': 'status-critical'
    };
    return classMap[status] || 'status-default';
  }

  formatDaysToTarget(days: number | null): string {
    if (days === null) return 'N/A';
    if (days === 0) return 'Objectif atteint';
    if (days === 1) return '1 jour';
    if (days < 7) return `${days} jours`;
    if (days < 30) {
      const weeks = Math.ceil(days / 7);
      return `${weeks} semaine${weeks > 1 ? 's' : ''}`;
    }
    const months = Math.ceil(days / 30);
    return `${months} mois`;
  }

  getProgressBarColor(rate: number): 'primary' | 'accent' | 'warn' {
    if (rate < 20) return 'warn';
    if (rate < 50) return 'accent';
    return 'primary';
  }

  getTotalStarted(survey: SurveyEnriched): number {
    const completed = survey.completed_participants || 0;
    const inProgress = survey.in_progress_participants || 0;
    const abandoned = survey.abandoned_participants || 0;
    return completed + inProgress + abandoned;
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat('fr-FR').format(value);
  }

  // ================================================================
  // ACTIONS SONDAGES
  // ================================================================

  viewSurvey(survey: Survey): void {
    this.router.navigate(['/surveys', survey.id]);
  }

  editSurvey(survey: Survey): void {
    this.router.navigate(['/surveys', survey.id, 'edit']);
  }

  duplicateSurvey(survey: Survey): void {
    this.router.navigate(['/surveys', survey.id, 'duplicate']);
  }

  previewSurvey(survey: Survey): void {
    this.router.navigate(['/surveys', survey.id, 'preview']);
  }

  async publishSurvey(survey: Survey): Promise<void> {
    if (!confirm(`Publier le sondage "${survey.title}" ?`)) return;

    this.surveysService.publishSurvey(survey.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.showNotification('Sondage publié avec succès', 'success');
          this.loadData();
          this.loadStats();
        },
        error: (error) => {
          console.error('Erreur lors de la publication:', error);
          this.showNotification('Erreur lors de la publication', 'error');
        }
      });
  }

  async pauseSurvey(survey: Survey): Promise<void> {
    if (!confirm(`Suspendre le sondage "${survey.title}" ?`)) return;

    this.surveysService.pauseSurvey(survey.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.showNotification('Sondage suspendu avec succès', 'success');
          this.loadData();
          this.loadStats();
        },
        error: (error) => {
          console.error('Erreur lors de la suspension:', error);
          this.showNotification('Erreur lors de la suspension', 'error');
        }
      });
  }

  async resumeSurvey(survey: Survey): Promise<void> {
    if (!confirm(`Réactiver le sondage "${survey.title}" ?`)) return;

    this.surveysService.resumeSurvey(survey.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.showNotification('Sondage réactivé avec succès', 'success');
          this.loadData();
          this.loadStats();
        },
        error: (error) => {
          console.error('Erreur lors de la réactivation:', error);
          this.showNotification(
            error.error?.message || 'Erreur lors de la réactivation',
            'error'
          );
        }
      });
  }

  async deactivateSurvey(survey: Survey): Promise<void> {
    const confirmText = `Archiver définitivement le sondage "${survey.title}" ?\n\nCette action est irréversible.`;
    if (!confirm(confirmText)) return;

    this.surveysService.deactivateSurvey(survey.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.showNotification('Sondage archivé avec succès', 'success');
          this.loadData();
          this.loadStats();
        },
        error: (error) => {
          console.error('Erreur lors de l\'archivage:', error);
          this.showNotification(
            error.error?.message || 'Erreur lors de l\'archivage',
            'error'
          );
        }
      });
  }

  async toggleSurveyStatus(survey: Survey): Promise<void> {
    const action = survey.status === 'active' ? 'suspendre' : 'réactiver';
    if (!confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} le sondage "${survey.title}" ?`)) return;

    this.surveysService.toggleSurveyStatus(survey.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          const actionPast = response.status === 'active' ? 'réactivé' : 'suspendu';
          this.showNotification(`Sondage ${actionPast} avec succès`, 'success');
          this.loadData();
          this.loadStats();
        },
        error: (error) => {
          console.error('Erreur lors du changement de statut:', error);
          this.showNotification(
            error.error?.message || 'Erreur lors du changement de statut',
            'error'
          );
        }
      });
  }

  async deleteSurvey(survey: Survey): Promise<void> {
    const confirmText = `Supprimer le sondage "${survey.title}" ?\n\nCette action est irréversible.`;
    if (!confirm(confirmText)) return;

    this.surveysService.deleteSurvey(survey.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.showNotification('Sondage supprimé avec succès', 'success');
          this.loadData();
          this.loadStats();
        },
        error: (error) => {
          console.error('Erreur lors de la suppression:', error);
          this.showNotification('Erreur lors de la suppression', 'error');
        }
      });
  }

  createNewSurvey(): void {
    this.router.navigate(['/surveys/new']);
  }

  /**
   * 📥 Ouvrir le dialogue d'export matriciel
   * Permet d'exporter tous les sondages ou seulement les sélectionnés
   */
  exportSurveys(): void {
    // Si des sondages sont sélectionnés, les pré-sélectionner dans le dialogue
    const preselectedIds = this.selection.selected.map(s => s.id);

    const dialogRef = this.dialog.open(PanelistMatrixExportDialogComponent, {
      width: '600px',
      maxHeight: '90vh',
      data: {
        preselectedSurveyIds: preselectedIds.length > 0 ? preselectedIds : undefined
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result?.success) {
        this.showNotification(`Export "${result.filename}" téléchargé avec succès`, 'success');
      }
    });
  }


// ================================================================
// 4. AJOUTER UNE MÉTHODE POUR EXPORT RAPIDE D'UN SONDAGE
// ================================================================

  /**
   * 📥 Export matriciel rapide pour un sondage spécifique
   */
  exportSingleSurveyMatrix(survey: Survey): void {
    const dialogRef = this.dialog.open(PanelistMatrixExportDialogComponent, {
      width: '600px',
      maxHeight: '90vh',
      data: {
        preselectedSurveyIds: [survey.id]
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result?.success) {
        this.showNotification(`Export "${result.filename}" téléchargé avec succès`, 'success');
      }
    });
  }


// ================================================================
// 5. AJOUTER L'EXPORT DANS LES BULK ACTIONS
// ================================================================

  /**
   * 📥 Export matriciel des sondages sélectionnés
   */
  bulkExport(): void {
    if (this.selection.selected.length === 0) {
      this.showNotification('Sélectionnez au moins un sondage', 'error');
      return;
    }

    const dialogRef = this.dialog.open(PanelistMatrixExportDialogComponent, {
      width: '600px',
      maxHeight: '90vh',
      data: {
        preselectedSurveyIds: this.selection.selected.map(s => s.id)
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result?.success) {
        this.showNotification(`Export "${result.filename}" téléchargé avec succès`, 'success');
        this.selection.clear();
      }
    });
  }

  // ================================================================
  // BULK ACTIONS
  // ================================================================

  async bulkPublish(): Promise<void> {
    if (this.selection.selected.length === 0) return;

    if (!confirm(`Publier ${this.selection.selected.length} sondage(s) ?`)) return;

    const action: BulkSurveyActionDto = {
      survey_ids: this.selection.selected.map(s => s.id),
      action: 'publish'
    };

    this.surveysService.bulkAction(action)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.showNotification(`${this.selection.selected.length} sondage(s) publié(s) avec succès`, 'success');
          this.loadData();
          this.loadStats();
          this.selection.clear();
        },
        error: (error) => {
          console.error('Erreur lors de la publication en masse:', error);
          this.showNotification('Erreur lors de la publication en masse', 'error');
        }
      });
  }

  async bulkPause(): Promise<void> {
    if (this.selection.selected.length === 0) return;

    if (!confirm(`Suspendre ${this.selection.selected.length} sondage(s) ?`)) return;

    const action: BulkSurveyActionDto = {
      survey_ids: this.selection.selected.map(s => s.id),
      action: 'pause'
    };

    this.surveysService.bulkAction(action)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.showNotification(`${this.selection.selected.length} sondage(s) suspendu(s) avec succès`, 'success');
          this.loadData();
          this.loadStats();
          this.selection.clear();
        },
        error: (error) => {
          console.error('Erreur lors de la suspension en masse:', error);
          this.showNotification('Erreur lors de la suspension en masse', 'error');
        }
      });
  }

  async bulkArchive(): Promise<void> {
    if (this.selection.selected.length === 0) return;

    if (!confirm(`Archiver ${this.selection.selected.length} sondage(s) ?`)) return;

    const action: BulkSurveyActionDto = {
      survey_ids: this.selection.selected.map(s => s.id),
      action: 'archive'
    };

    this.surveysService.bulkAction(action)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.showNotification(`${this.selection.selected.length} sondage(s) archivé(s) avec succès`, 'success');
          this.loadData();
          this.loadStats();
          this.selection.clear();
        },
        error: (error) => {
          console.error('Erreur lors de l\'archivage en masse:', error);
          this.showNotification('Erreur lors de l\'archivage en masse', 'error');
        }
      });
  }

  // ================================================================
  // MÉTHODES UTILITAIRES
  // ================================================================

  private showNotification(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 5000,
      panelClass: [`${type}-snackbar`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }

  trackBySurveyId(index: number, survey: Survey): number {
    return survey?.id || index;
  }

  trackByColumnKey(index: number, column: any): string {
    return column.key;
  }


}
