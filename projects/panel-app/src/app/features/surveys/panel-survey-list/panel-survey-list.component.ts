// panel-survey-list.component.ts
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
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatBadgeModule } from '@angular/material/badge';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatRippleModule } from '@angular/material/core';
import { MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { MatButtonToggleModule } from '@angular/material/button-toggle';

// Services


// RxJS
import { debounceTime, distinctUntilChanged, catchError, finalize } from 'rxjs/operators';
import { of, Subject } from 'rxjs';
import {
  PanelListSort,
  PanelListStatus,
  PanelSurveyListItem, PanelSurveyListResponse,
  PanelSurveysService
} from '@panel/features/surveys/panel-surveys.service';

@Component({
  selector: 'app-panel-survey-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatBadgeModule,
    MatProgressBarModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTooltipModule,
    MatMenuModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatRippleModule,
    MatBottomSheetModule,
    MatButtonToggleModule,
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

  // Filter Controls
  searchControl = new FormControl<string>('');
  selectedTabIndex = 0;
  selectedSort: PanelListSort = 'published_at';
  sortOrder: 'asc' | 'desc' = 'desc';
  currentStatus: PanelListStatus = 'all';

  // Pagination
  private limit = 12;
  private loadMoreSubject = new Subject<void>();

  // Computed values
  availableCount = computed(() =>
    this.surveys().filter(s => s.my_status === 'none').length
  );

  inProgressCount = computed(() =>
    this.surveys().filter(s => s.my_status === 'in_progress').length
  );

  completedCount = computed(() =>
    this.surveys().filter(s => s.my_status === 'completed').length
  );

  totalPointsAvailable = computed(() =>
    this.surveys()
      .filter(s => s.my_status === 'none')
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
            pagination: { page: 1, limit: this.limit, total: 0, totalActive: 0, totalPages: 1 }
          } as PanelSurveyListResponse);
        }),
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(response => {
        const { data, pagination } = response;

        if (reset) {
          this.surveys.set(data);
        } else {
          this.surveys.update(current => [...current, ...data]);
        }

        this.totalSurveys.set(pagination.total || 0);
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

  // Navigation methods - CORRIGÉ
  startSurvey(surveyId: number): void {
    this.router.navigate(['/surveys', surveyId, 'take']);
  }

  continueSurvey(surveyId: number): void {
    this.router.navigate(['/surveys', surveyId, 'take']);
  }

  viewResults(surveyId: number): void {
    this.router.navigate(['/surveys', surveyId]);
  }

  viewDetails(surveyId: number): void {
    this.router.navigate(['/surveys', surveyId]);
  }

  shareSurvey(surveyId: number): void {
    const url = `${window.location.origin}/surveys/${surveyId}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        this.snackBar.open('Lien copié dans le presse-papier!', 'OK', { duration: 2000 });
      }).catch(() => {
        this.snackBar.open('Impossible de copier le lien', 'OK', { duration: 2000 });
      });
    } else {
      this.snackBar.open(`Lien: ${url}`, 'Fermer', { duration: 4000 });
    }
  }

  trackBySurveyId(_: number, survey: PanelSurveyListItem): number {
    return survey.id;
  }

  // Utils pour l'UI
  getStatusLabel(status: 'none'|'in_progress'|'completed'): string {
    const labels: Record<typeof status, string> = {
      none: 'Nouveau',
      in_progress: 'En cours',
      completed: 'Complété',
    };
    return labels[status];
  }

  getStatusIcon(status: 'none'|'in_progress'|'completed'): string {
    const icons: Record<typeof status, string> = {
      none: 'fiber_new',
      in_progress: 'schedule',
      completed: 'check_circle',
    };
    return icons[status];
  }

  getCategoryIcon(category?: string): string {
    if (!category) return 'category';
    const map: Record<string, string> = {
      marketing: 'campaign',
      satisfaction: 'sentiment_satisfied',
      product: 'shopping_bag',
      service: 'support_agent',
      research: 'science',
      opinion: 'forum',
      lifestyle: 'style',
      technology: 'computer',
      health: 'health_and_safety',
      education: 'school',
      finance: 'account_balance',
      entertainment: 'movie',
    };
    return map[category.toLowerCase()] || 'category';
  }

  getProgressPercent(s: PanelSurveyListItem): number {
    const frac = (s as any).my_progress ?? 0;
    const pct = Math.max(0, Math.min(100, Math.round(frac * 100)));
    return pct;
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

  formatDuration(minutes?: number): string {
    if (!minutes) return '~ 5 min';
    if (minutes < 60) return `~ ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}min` : `${hours}h`;
  }

  isNewSurvey(publishedAt?: string): boolean {
    if (!publishedAt) return false;
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    return new Date(publishedAt) > threeDaysAgo;
  }

  isMobile(): boolean {
    return typeof window !== 'undefined' && window.innerWidth < 768;
  }

  scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  openFilterDialog(): void {
    this.snackBar.open('Filtres avancés à venir', 'OK', { duration: 2000 });
  }
}
