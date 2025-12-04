// ================================================================
// projects/panel-app/src/app/features/surveys/panel-survey-list.component.ts
// ✅ VERSION CORRIGÉE AVEC COMPTEURS DU BACKEND
// ================================================================

import {
  Component,
  OnInit,
  signal,
  computed,
  inject,
  DestroyRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

// Angular Material
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatProgressBarModule } from '@angular/material/progress-bar';

// Services
import {
  PanelListSort,
  PanelListStatus,
  PanelSurveyListItem,
  PanelSurveyListResponse,
  PanelSurveysService,
  SurveyStatusCounts
} from '@panel/features/surveys/panel-surveys.service';

// Components
import { SurveyCardComponent } from '@shared/components/survey-card/survey-card.component';

// RxJS
import { debounceTime, distinctUntilChanged, catchError, finalize } from 'rxjs/operators';
import { of, Subject } from 'rxjs';

@Component({
  selector: 'app-panel-survey-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatButtonToggleModule,
    MatProgressBarModule,
    SurveyCardComponent,
  ],
  templateUrl: './panel-survey-list.component.html',
  styleUrls: ['./panel-survey-list.component.scss']
})
export class PanelSurveyListComponent implements OnInit {
  private panelService = inject(PanelSurveysService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private destroyRef = inject(DestroyRef);

  // State Signals
  surveys = signal<PanelSurveyListItem[]>([]);
  isLoading = signal(false);
  hasMore = signal(true);
  currentPage = signal(1);
  totalSurveys = signal(0);

  // ✅ NOUVEAU : Compteurs du backend
  statusCounts = signal<SurveyStatusCounts>({
    all: 0,
    available: 0,
    in_progress: 0,
    completed: 0
  });

  // Filter Controls
  searchControl = new FormControl<string>('');
  selectedTabIndex = 0;
  selectedSort: PanelListSort = 'published_at';
  sortOrder: 'asc' | 'desc' = 'desc';
  currentStatus: PanelListStatus = 'all';

  // Pagination
  private limit = 12;
  private loadMoreSubject = new Subject<void>();

  // ✅ OPTION A (FALLBACK) : Computed basés sur les sondages chargés
  // Utilisés uniquement si le backend ne renvoie pas les counts
  availableCountLocal = computed(() =>
    this.surveys().filter(s => !s.my_status || s.my_status === 'none').length
  );

  inProgressCountLocal = computed(() =>
    this.surveys().filter(s => s.my_status === 'in_progress').length
  );

  completedCountLocal = computed(() =>
    this.surveys().filter(s => s.my_status === 'completed').length
  );

  // ✅ NOUVEAU : Computed qui utilise les counts du backend ou fallback local
  availableCount = computed(() => {
    const backendCounts = this.statusCounts();
    return backendCounts.available > 0 || backendCounts.all > 0
      ? backendCounts.available
      : this.availableCountLocal();
  });

  inProgressCount = computed(() => {
    const backendCounts = this.statusCounts();
    return backendCounts.in_progress > 0 || backendCounts.all > 0
      ? backendCounts.in_progress
      : this.inProgressCountLocal();
  });

  completedCount = computed(() => {
    const backendCounts = this.statusCounts();
    return backendCounts.completed > 0 || backendCounts.all > 0
      ? backendCounts.completed
      : this.completedCountLocal();
  });

  allCount = computed(() => {
    const backendCounts = this.statusCounts();
    return backendCounts.all > 0
      ? backendCounts.all
      : this.surveys().length;
  });

  totalPointsAvailable = computed(() =>
    this.surveys()
      .filter(s => !s.my_status || s.my_status === 'none')
      .reduce((sum, s) => sum + (s.points_reward || 0), 0)
  );

  surveysCount = computed(() => this.surveys().length);

  ngOnInit(): void {
    this.setupSearchListener();
    this.loadSurveys();
    this.setupLoadMoreListener();
  }

  private setupSearchListener(): void {
    this.searchControl.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.currentPage.set(1);
        this.loadSurveys(true);
      });
  }

  private setupLoadMoreListener(): void {
    this.loadMoreSubject
      .pipe(
        debounceTime(200),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        if (!this.isLoading() && this.hasMore()) {
          this.loadMoreSurveys();
        }
      });
  }

  loadSurveys(reset = false): void {
    if (this.isLoading()) return;
    this.isLoading.set(true);

    if (reset) {
      this.surveys.set([]);
      this.currentPage.set(1);
    }

    const params = {
      page: this.currentPage(),
      limit: this.limit,
      search: this.searchControl.value || undefined,
      status: this.currentStatus,
      sort: this.selectedSort,
      order: this.sortOrder
    };

    this.panelService.list(params)
      .pipe(
        catchError(error => {
          console.error('Error loading surveys:', error);
          this.snackBar.open('Erreur lors du chargement des sondages', 'Fermer', { duration: 3000 });
          return of({
            data: [],
            pagination: { page: 1, limit: this.limit, total: 0, totalPages: 1 },
            counts: { all: 0, available: 0, in_progress: 0, completed: 0 }
          } as PanelSurveyListResponse);
        }),
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(response => {
        const { data, pagination, counts } = response;

        if (reset) {
          this.surveys.set(data);
        } else {
          this.surveys.update(current => [...current, ...data]);
        }

        this.totalSurveys.set(pagination.total || 0);

        // ✅ NOUVEAU : Mettre à jour les compteurs si fournis par le backend
        if (counts) {
          this.statusCounts.set(counts);
        }

        const computedHasMore = this.currentPage() < (pagination.totalPages || 1);
        this.hasMore.set(computedHasMore);
      });
  }

  loadMoreSurveys(): void {
    this.currentPage.update(p => p + 1);
    this.loadSurveys(false);
  }

  onTabChange(index: number): void {
    const statusMap: PanelListStatus[] = ['all', 'available', 'in_progress', 'completed'];
    this.currentStatus = statusMap[index] ?? 'all';
    this.currentPage.set(1);
    this.loadSurveys(true);
  }

  onSortChange(sort: PanelListSort): void {
    this.selectedSort = sort;
    this.currentPage.set(1);
    this.loadSurveys(true);
  }

  toggleSortOrder(): void {
    this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
    this.currentPage.set(1);
    this.loadSurveys(true);
  }

  resetFilters(): void {
    this.searchControl.setValue('');
    this.selectedTabIndex = 0;
    this.currentStatus = 'all';
    this.selectedSort = 'published_at';
    this.sortOrder = 'desc';
    this.currentPage.set(1);
    this.loadSurveys(true);
  }

  onScrollEnd(): void {
    this.loadMoreSubject.next();
  }

  // ============================================
  // HANDLERS POUR SURVEY CARD COMPONENT
  // ============================================

  handleStartSurvey(survey: PanelSurveyListItem): void {
    console.log('🚀 Démarrage sondage:', survey);
    this.router.navigate(['/surveys', survey.id, 'take']);
  }

  handleContinueSurvey(survey: PanelSurveyListItem): void {
    console.log('▶️ Continuation sondage:', survey);
    this.router.navigate(['/surveys', survey.id, 'take']);
  }

  handleViewResults(survey: PanelSurveyListItem): void {
    console.log('📊 Voir résultats:', survey);
    this.router.navigate(['/surveys', survey.id]);
  }

  handleLike(event: { survey: PanelSurveyListItem; liked: boolean }): void {
    console.log('❤️ Like toggled:', event);
  }

  handleComment(survey: PanelSurveyListItem): void {
    console.log('💬 Commentaire ajouté sur:', survey);
  }

  handleShare(survey: PanelSurveyListItem): void {
    console.log('🔗 Sondage partagé:', survey);
  }

  // ============================================
  // Utilitaires pour l'UI
  // ============================================

  trackBySurveyId(_: number, survey: PanelSurveyListItem): number {
    return survey.id;
  }

  getEmptyStateMessage(): string {
    switch (this.currentStatus) {
      case 'available':
        return 'Aucun nouveau sondage disponible';
      case 'in_progress':
        return 'Aucun sondage en cours';
      case 'completed':
        return 'Aucun sondage complété';
      default:
        return this.searchControl.value
          ? 'Aucun résultat pour votre recherche'
          : 'Aucun sondage disponible';
    }
  }

  getEmptyStateDescription(): string {
    switch (this.currentStatus) {
      case 'available':
        return 'Revenez plus tard pour découvrir de nouveaux sondages';
      case 'in_progress':
        return 'Commencez un nouveau sondage pour le voir apparaître ici';
      case 'completed':
        return 'Participez à des sondages pour voir vos complétions';
      default:
        return this.searchControl.value
          ? 'Essayez avec d\'autres termes de recherche'
          : 'Les sondages apparaîtront ici';
    }
  }

  scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  isMobile(): boolean {
    return typeof window !== 'undefined' && window.innerWidth < 768;
  }
}
