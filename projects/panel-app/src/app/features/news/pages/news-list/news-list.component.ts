// src/app/features/news/pages/news-list/news-list.component.ts

import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatMenuModule } from '@angular/material/menu';
import {NewsCardComponent} from '@shared/components/news/components/news-card/news-card.component';
import {NewsService} from '@services/news/news.service';
import {NewsQueryParams} from '@services/news';

@Component({
  selector: 'app-news-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FormsModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatMenuModule,
    NewsCardComponent,
  ],
  template: `
    <div class="news-page">
      <!-- Header -->
      <header class="page-header">
        <h1>Actualités</h1>
        <p class="subtitle">Restez informé des dernières nouvelles</p>
      </header>

      <!-- Featured Carousel -->
      @if (newsService.featuredArticles().length > 0) {
        <section class="featured-section">
          <h2 class="section-title">
            <mat-icon>star</mat-icon>
            À la une
          </h2>
          <div class="featured-scroll">
            @for (article of newsService.featuredArticles(); track article.id) {
              <div class="featured-item">
                <app-news-card
                  [article]="article"
                  (like)="onLike($event)"
                  (share)="onShare($event)">
                </app-news-card>
              </div>
            }
          </div>
        </section>
      }

      <!-- Filters -->
      <section class="filters-section">
        <div class="search-box">
          <mat-icon>search</mat-icon>
          <input
            type="text"
            placeholder="Rechercher un article..."
            [(ngModel)]="searchQuery"
            (input)="onSearch()">
          @if (searchQuery()) {
            <button mat-icon-button (click)="clearSearch()">
              <mat-icon>close</mat-icon>
            </button>
          }
        </div>

        <div class="filter-chips">
          <mat-chip-listbox
            [value]="selectedCategory()"
            (change)="onCategoryChange($event.value)">
            <mat-chip-option value="">Tous</mat-chip-option>
            @for (cat of newsService.categories(); track cat.category) {
              <mat-chip-option [value]="cat.category">
                {{ cat.category }} ({{ cat.count }})
              </mat-chip-option>
            }
          </mat-chip-listbox>
        </div>

        <div class="sort-menu">
          <button mat-button [matMenuTriggerFor]="sortMenu">
            <mat-icon>sort</mat-icon>
            {{ sortLabel() }}
          </button>
          <mat-menu #sortMenu="matMenu">
            <button mat-menu-item (click)="onSortChange('published_at', 'desc')">
              <mat-icon>schedule</mat-icon>
              Plus récents
            </button>
            <button mat-menu-item (click)="onSortChange('published_at', 'asc')">
              <mat-icon>history</mat-icon>
              Plus anciens
            </button>
            <button mat-menu-item (click)="onSortChange('view_count', 'desc')">
              <mat-icon>visibility</mat-icon>
              Plus vus
            </button>
            <button mat-menu-item (click)="onSortChange('like_count', 'desc')">
              <mat-icon>favorite</mat-icon>
              Plus aimés
            </button>
          </mat-menu>
        </div>
      </section>

      <!-- Articles Grid -->
      <section class="articles-section">
        @if (newsService.loading() && newsService.articles().length === 0) {
          <div class="loading-state">
            <mat-spinner diameter="40"></mat-spinner>
            <p>Chargement des articles...</p>
          </div>
        } @else if (newsService.articles().length === 0) {
          <div class="empty-state">
            <mat-icon>article</mat-icon>
            <h3>Aucun article trouvé</h3>
            <p>
              @if (searchQuery() || selectedCategory()) {
                Essayez de modifier vos filtres
              } @else {
                Revenez plus tard pour découvrir nos actualités
              }
            </p>
            @if (searchQuery() || selectedCategory()) {
              <button mat-stroked-button (click)="resetFilters()">
                <mat-icon>refresh</mat-icon>
                Réinitialiser les filtres
              </button>
            }
          </div>
        } @else {
          <div class="articles-grid">
            @for (article of newsService.articles(); track article.id) {
              <app-news-card
                [article]="article"
                (like)="onLike($event)"
                (share)="onShare($event)">
              </app-news-card>
            }
          </div>

          <!-- Load More -->
          @if (newsService.hasMore()) {
            <div class="load-more">
              @if (newsService.loading()) {
                <mat-spinner diameter="32"></mat-spinner>
              } @else {
                <button mat-stroked-button color="primary" (click)="loadMore()">
                  <mat-icon>expand_more</mat-icon>
                  Voir plus d'articles
                </button>
              }
            </div>
          }

          <!-- Stats -->
          <p class="articles-count">
            {{ newsService.articles().length }} sur {{ newsService.totalArticles() }} articles
          </p>
        }
      </section>
    </div>
  `,
  styles: [`
    .news-page {
      min-height: 100vh;
      background: var(--background-color, #f5f5f5);
      padding-bottom: 80px; // Pour bottom-nav
    }

    .page-header {
      background: linear-gradient(135deg, var(--primary-color, #f97316) 0%, var(--primary-dark, #ea580c) 100%);
      color: white;
      padding: 24px 16px;
      text-align: center;

      h1 {
        margin: 0;
        font-size: 24px;
        font-weight: 700;
      }

      .subtitle {
        margin: 8px 0 0 0;
        opacity: 0.9;
        font-size: 14px;
      }
    }

    /* Featured Section */
    .featured-section {
      padding: 16px;

      .section-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 18px;
        font-weight: 600;
        margin: 0 0 12px 0;

        mat-icon {
          color: var(--primary-color, #f97316);
        }
      }

      .featured-scroll {
        display: flex;
        gap: 16px;
        overflow-x: auto;
        padding-bottom: 8px;
        scroll-snap-type: x mandatory;
        -webkit-overflow-scrolling: touch;

        &::-webkit-scrollbar {
          height: 4px;
        }

        &::-webkit-scrollbar-thumb {
          background: var(--primary-color, #f97316);
          border-radius: 2px;
        }

        .featured-item {
          flex: 0 0 280px;
          scroll-snap-align: start;
        }
      }
    }

    /* Filters */
    .filters-section {
      padding: 0 16px 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;

      .search-box {
        display: flex;
        align-items: center;
        gap: 8px;
        background: white;
        border-radius: 12px;
        padding: 8px 12px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);

        mat-icon {
          color: var(--text-secondary, #666);
        }

        input {
          flex: 1;
          border: none;
          outline: none;
          font-size: 14px;
          background: transparent;

          &::placeholder {
            color: var(--text-secondary, #999);
          }
        }
      }

      .filter-chips {
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;

        mat-chip-listbox {
          display: flex;
          flex-wrap: nowrap;
        }
      }

      .sort-menu {
        display: flex;
        justify-content: flex-end;

        button {
          font-size: 13px;
        }
      }
    }

    /* Articles Grid */
    .articles-section {
      padding: 0 16px;

      .articles-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
        gap: 16px;
      }

      .loading-state, .empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 48px 24px;
        text-align: center;

        mat-icon {
          font-size: 64px;
          width: 64px;
          height: 64px;
          color: var(--text-secondary, #999);
          margin-bottom: 16px;
        }

        h3 {
          margin: 0 0 8px 0;
          font-size: 18px;
          color: var(--text-primary, #1a1a1a);
        }

        p {
          margin: 0 0 16px 0;
          color: var(--text-secondary, #666);
        }
      }

      .load-more {
        display: flex;
        justify-content: center;
        padding: 24px 0;
      }

      .articles-count {
        text-align: center;
        font-size: 13px;
        color: var(--text-secondary, #666);
        margin-top: 16px;
      }
    }

    /* Responsive */
    @media (max-width: 599px) {
      .articles-grid {
        grid-template-columns: 1fr !important;
      }

      .featured-item {
        flex: 0 0 85vw !important;
      }
    }
  `]
})
export class NewsListComponent implements OnInit {
  newsService = inject(NewsService);

  // Local state
  searchQuery = signal('');
  selectedCategory = signal('');
  sortBy = signal<'published_at' | 'view_count' | 'like_count'>('published_at');
  sortOrder = signal<'asc' | 'desc'>('desc');

  // Computed
  sortLabel = computed(() => {
    const sorts: Record<string, string> = {
      'published_at_desc': 'Plus récents',
      'published_at_asc': 'Plus anciens',
      'view_count_desc': 'Plus vus',
      'like_count_desc': 'Plus aimés',
    };
    return sorts[`${this.sortBy()}_${this.sortOrder()}`] || 'Trier';
  });

  private searchTimeout: any;

  ngOnInit(): void {
    this.loadInitialData();
  }

  private loadInitialData(): void {
    // Charger featured, categories et articles en parallèle
    this.newsService.getFeaturedArticles().subscribe();
    this.newsService.getCategories().subscribe();
    this.loadArticles();
  }

  private loadArticles(): void {
    const params: NewsQueryParams = {
      page: 1,
      limit: 10,
      sortBy: this.sortBy(),
      sortOrder: this.sortOrder(),
    };

    if (this.searchQuery()) {
      params.search = this.searchQuery();
    }

    if (this.selectedCategory()) {
      params.category = this.selectedCategory();
    }

    this.newsService.getArticles(params).subscribe();
  }

  onSearch(): void {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => {
      this.loadArticles();
    }, 300);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.loadArticles();
  }

  onCategoryChange(category: string): void {
    this.selectedCategory.set(category);
    this.loadArticles();
  }

  onSortChange(sortBy: 'published_at' | 'view_count' | 'like_count', sortOrder: 'asc' | 'desc'): void {
    this.sortBy.set(sortBy);
    this.sortOrder.set(sortOrder);
    this.loadArticles();
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedCategory.set('');
    this.sortBy.set('published_at');
    this.sortOrder.set('desc');
    this.loadArticles();
  }

  loadMore(): void {
    const params: NewsQueryParams = {
      sortBy: this.sortBy(),
      sortOrder: this.sortOrder(),
    };

    if (this.searchQuery()) {
      params.search = this.searchQuery();
    }

    if (this.selectedCategory()) {
      params.category = this.selectedCategory();
    }

    this.newsService.loadMore(params);
  }

  onLike(articleId: number): void {
    this.newsService.toggleLike(articleId).subscribe();
  }

  onShare(articleId: number): void {
    const article = this.newsService.articles().find(a => a.id === articleId);
    if (article && navigator.share) {
      navigator.share({
        title: article.title,
        text: article.excerpt || '',
        url: `${window.location.origin}/news/${article.slug}`,
      });
    }
  }
}
