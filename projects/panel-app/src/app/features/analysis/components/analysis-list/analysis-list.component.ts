// ================================================================
// COMPONENT - ANALYSIS LIST MODERNE
// projects/panel-app/src/app/features/analysis/components/analysis-list/analysis-list.component.ts
// ✅ VERSION CORRIGÉE AVEC FAVORIS ET COMPTEURS DYNAMIQUES
// ================================================================

import { Component, OnInit, HostListener, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

import { PanelAnalysisService, AnalysisCardData, AnalysisFilters } from '../../services/panel-analysis.service';
import { AnalysisCardComponent } from '@shared/components/analysis-card/analysis-card.component';

interface TabItem {
  label: string;
  icon: string;
  badge?: number;
}

@Component({
  selector: 'app-analysis-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatTabsModule,
    MatMenuModule,
    MatSnackBarModule,
    AnalysisCardComponent
  ],
  templateUrl: './analysis-list.component.html',
  styleUrls: ['./analysis-list.component.scss']
})
export class AnalysisListComponent implements OnInit {
  private analysisService = inject(PanelAnalysisService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private snackBar = inject(MatSnackBar);

  // Signals
  analyses = signal<AnalysisCardData[]>([]);
  trending = signal<AnalysisCardData[]>([]);
  popular = signal<AnalysisCardData[]>([]);
  isLoading = signal(false);
  showScrollTop = signal(false);

  // Pagination
  currentPage = signal(1);
  totalPages = signal(1);
  totalAnalyses = signal(0);

  // ✅ NOUVEAU : Compteur de favoris
  favoritesCount = signal(0);

  // Filtres
  searchQuery = '';
  selectedSort: 'recent' | 'popular' | 'trending' | 'views' = 'recent';
  selectedTab = 0;

  // Tabs configuration - badges mis à jour dynamiquement
  tabs: TabItem[] = [
    { label: 'Toutes', icon: 'article' },
    { label: 'Tendances', icon: 'local_fire_department', badge: 0 },
    { label: 'Populaires', icon: 'star', badge: 0 },
    { label: 'Favoris', icon: 'favorite', badge: 0 }
  ];

  sortOptions: Array<{ value: 'recent' | 'popular' | 'trending' | 'views'; label: string }> = [
    { value: 'recent', label: '🕐 Plus récentes' },
    { value: 'popular', label: '⭐ Plus populaires' },
    { value: 'trending', label: '🔥 Tendances' },
    { value: 'views', label: '👁️ Plus vues' }
  ];

  ngOnInit() {
    // Charger les sections pour les badges
    this.loadTrending();
    this.loadPopular();
    this.loadFavoritesCount();

    // Charger la liste principale selon le filtre de route
    const filter = this.route.snapshot.data['filter'];
    if (filter === 'trending') {
      this.selectedTab = 1;
      this.loadTrending();
    } else if (filter === 'popular') {
      this.selectedTab = 2;
      this.loadPopular();
    } else if (filter === 'favorites') {
      this.selectedTab = 3;
      this.loadFavorites();
    } else {
      this.loadAnalyses();
    }
  }

  // ============================================
  // Scroll Listener pour FAB
  // ============================================

  @HostListener('window:scroll')
  onWindowScroll() {
    this.showScrollTop.set(window.scrollY > 300);
  }

  // ============================================
  // Chargement des données
  // ============================================

  loadAnalyses(page: number = 1) {
    this.isLoading.set(true);

    const filters: AnalysisFilters = {
      search: this.searchQuery || undefined,
      sortBy: this.selectedSort,
      page,
      limit: 12
    };

    this.analysisService.getAll(filters).subscribe({
      next: (response) => {
        this.analyses.set(response.data);
        this.currentPage.set(response.meta.page);
        this.totalPages.set(response.meta.totalPages);
        this.totalAnalyses.set(response.meta.total);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading analyses:', error);
        this.showError('Erreur lors du chargement des analyses');
        this.isLoading.set(false);
      }
    });
  }

  loadTrending() {
    this.analysisService.getTrending(6).subscribe({
      next: (response) => {
        this.trending.set(response.data);

        // ✅ Update badge dynamiquement
        const trendingTab = this.tabs.find(t => t.label === 'Tendances');
        if (trendingTab) {
          trendingTab.badge = response.data.length;
        }
      },
      error: (error) => {
        console.error('Error loading trending:', error);
      }
    });
  }

  loadPopular() {
    this.analysisService.getPopular(6).subscribe({
      next: (response) => {
        this.popular.set(response.data);

        // ✅ Update badge dynamiquement
        const popularTab = this.tabs.find(t => t.label === 'Populaires');
        if (popularTab) {
          popularTab.badge = response.data.length;
        }
      },
      error: (error) => {
        console.error('Error loading popular:', error);
      }
    });
  }

  // ✅ Charger le compteur de favoris
  loadFavoritesCount() {
    this.analysisService.getFavoritesCount().subscribe({
      next: (response) => {
        this.favoritesCount.set(response.count);

        // Update badge
        const favoritesTab = this.tabs.find(t => t.label === 'Favoris');
        if (favoritesTab) {
          favoritesTab.badge = response.count;
        }
      },
      error: (error) => {
        console.error('Error loading favorites count:', error);
        // Silencieux - ne pas afficher d'erreur pour ça
      }
    });
  }

  // ✅ Charger les favoris
  loadFavorites() {
    this.isLoading.set(true);

    this.analysisService.getMyFavorites(1, 20).subscribe({
      next: (response) => {
        this.analyses.set(response.data);
        this.currentPage.set(response.meta.page);
        this.totalPages.set(response.meta.totalPages);
        this.isLoading.set(false);

        // Mettre à jour le badge
        const favoritesTab = this.tabs.find(t => t.label === 'Favoris');
        if (favoritesTab) {
          favoritesTab.badge = response.meta.total;
        }
      },
      error: (error) => {
        console.error('Error loading favorites:', error);

        if (error.status === 401) {
          this.showError('Connectez-vous pour voir vos favoris');
        } else {
          this.showError('Erreur lors du chargement des favoris');
        }

        this.analyses.set([]);
        this.isLoading.set(false);
      }
    });
  }

  // ============================================
  // Actions
  // ============================================

  onSearch() {
    this.currentPage.set(1);
    this.loadAnalyses(1);
  }

  onSortChange() {
    this.currentPage.set(1);
    this.loadAnalyses(1);
  }

  onTabChange(index: number) {
    this.selectedTab = index;

    switch (index) {
      case 0: // Toutes
        this.loadAnalyses();
        break;
      case 1: // Tendances
        this.analyses.set(this.trending());
        this.totalPages.set(1);
        break;
      case 2: // Populaires
        this.analyses.set(this.popular());
        this.totalPages.set(1);
        break;
      case 3: // Favoris
        this.loadFavorites();
        break;
    }
  }

  onPageChange(page: number) {
    if (this.selectedTab === 3) {
      // Pagination pour les favoris
      this.loadFavoritesPage(page);
    } else {
      this.loadAnalyses(page);
    }
    this.scrollToTop();
  }

  // ✅ Pagination pour les favoris
  private loadFavoritesPage(page: number) {
    this.isLoading.set(true);

    this.analysisService.getMyFavorites(page, 12).subscribe({
      next: (response) => {
        this.analyses.set(response.data);
        this.currentPage.set(response.meta.page);
        this.totalPages.set(response.meta.totalPages);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading favorites page:', error);
        this.isLoading.set(false);
      }
    });
  }

  scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  handleReadAnalysis(analysis: AnalysisCardData) {
    this.router.navigate(['/analysis', analysis.id]);
  }

  handleLikeAnalysis(event: { analysis: AnalysisCardData; liked: boolean }) {
    console.log('Analysis liked:', event);

    // ✅ Mettre à jour le compteur de favoris
    if (event.liked) {
      this.favoritesCount.update(c => c + 1);
    } else {
      this.favoritesCount.update(c => Math.max(0, c - 1));
    }

    // Mettre à jour le badge
    const favoritesTab = this.tabs.find(t => t.label === 'Favoris');
    if (favoritesTab) {
      favoritesTab.badge = this.favoritesCount();
    }
  }

  handleCommentAnalysis(analysis: AnalysisCardData) {
    console.log('Analysis commented:', analysis);
  }

  handleShareAnalysis(analysis: AnalysisCardData) {
    console.log('Analysis shared:', analysis);
  }

  // ============================================
  // Pagination Helper
  // ============================================

  getPageNumbers(): number[] {
    const current = this.currentPage();
    const total = this.totalPages();
    const delta = 1;

    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const pages: number[] = [];
    pages.push(1);

    if (current > 3) {
      pages.push(-1);
    }

    const start = Math.max(2, current - delta);
    const end = Math.min(total - 1, current + delta);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (current < total - 2) {
      pages.push(-1);
    }

    if (total > 1) {
      pages.push(total);
    }

    return pages;
  }

  // ============================================
  // Utilitaires
  // ============================================

  private showError(message: string) {
    this.snackBar.open(message, 'Fermer', {
      duration: 4000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['error-snackbar']
    });
  }

  private showSuccess(message: string) {
    this.snackBar.open(message, 'Fermer', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['success-snackbar']
    });
  }
}
