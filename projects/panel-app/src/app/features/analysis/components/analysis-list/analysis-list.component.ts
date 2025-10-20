// ================================================================
// COMPONENT - ANALYSIS LIST MODERNE
// projects/panel-app/src/app/features/analysis/components/analysis-list/analysis-list.component.ts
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

import { PanelAnalysisService, AnalysisCardData, AnalysisFilters } from '../../services/panel-analysis.service';
import {AnalysisCardComponent} from '@shared/components/analysis-card/analysis-card.component';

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
    AnalysisCardComponent
  ],
  templateUrl: './analysis-list.component.html',
  styleUrls: ['./analysis-list.component.scss']
})
export class AnalysisListComponent implements OnInit {
  private analysisService = inject(PanelAnalysisService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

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

  // Filtres
  searchQuery = '';
  selectedSort: 'recent' | 'popular' | 'trending' | 'views' = 'recent';
  selectedTab = 0;

  // Tabs configuration
  tabs: TabItem[] = [
    { label: 'Toutes', icon: 'article' },
    { label: 'Tendances', icon: 'local_fire_department', badge: 6 },
    { label: 'Populaires', icon: 'star' },
    { label: 'Favoris', icon: 'favorite' }
  ];

  sortOptions: Array<{ value: 'recent' | 'popular' | 'trending' | 'views'; label: string }> = [
    { value: 'recent', label: '🕐 Plus récentes' },
    { value: 'popular', label: '⭐ Plus populaires' },
    { value: 'trending', label: '🔥 Tendances' },
    { value: 'views', label: '👁️ Plus vues' }
  ];

  ngOnInit() {
    // Charger les sections
    this.loadTrending();
    this.loadPopular();

    // Charger la liste principale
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
        this.isLoading.set(false);
      }
    });
  }

  loadTrending() {
    this.analysisService.getTrending(6).subscribe({
      next: (response) => {
        this.trending.set(response.data);

        // Update badge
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
      },
      error: (error) => {
        console.error('Error loading popular:', error);
      }
    });
  }

  loadFavorites() {
    this.isLoading.set(true);
    this.analysisService.getMyFavorites(20).subscribe({
      next: (response) => {
        this.analyses.set(response.data);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading favorites:', error);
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

    if (index === 0) {
      this.loadAnalyses();
    } else if (index === 1) {
      this.analyses.set(this.trending());
    } else if (index === 2) {
      this.analyses.set(this.popular());
    } else if (index === 3) {
      this.loadFavorites();
    }
  }

  onPageChange(page: number) {
    this.loadAnalyses(page);
    this.scrollToTop();
  }

  scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  handleReadAnalysis(analysis: AnalysisCardData) {
    this.router.navigate(['/analysis', analysis.id]);
  }

  handleLikeAnalysis(event: { analysis: AnalysisCardData; liked: boolean }) {
    console.log('Analysis liked:', event);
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
}
