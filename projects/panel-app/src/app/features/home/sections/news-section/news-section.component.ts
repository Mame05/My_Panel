// ================================================================
// NEWS SECTION COMPONENT - RÉUTILISE NewsCardComponent
// projects/panel-app/src/app/features/home/sections/news-section/news-section.component.ts
// ================================================================

import {
  Component,
  Input,
  OnInit,
  inject,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

// ✅ Réutiliser le composant existant
import { NewsService } from '@services/news/news.service';
import { NewsArticle } from '@services/news/models/news.models';
import { TenantService } from '@services/tenant/tenant.service';
import {NewsCardComponent} from '@shared/components/news/components/news-card/news-card.component';

@Component({
  selector: 'app-news-section',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatIconModule,
    MatProgressSpinnerModule,
    NewsCardComponent, // ✅ Composant existant
  ],
  template: `
    <section class="news-section">
      <!-- Header -->
      <div class="section-header">
        <h3 class="section-title">{{ title }}</h3>
        @if (showViewAll && articles().length > 0) {
          <a routerLink="/news" class="view-all">
            Voir tout
            <mat-icon>chevron_right</mat-icon>
          </a>
        }
      </div>

      <!-- Loading -->
      @if (isLoading()) {
        <div class="loading-state">
          <mat-spinner diameter="32"></mat-spinner>
        </div>
      }

      <!-- Articles Grid -->
      @else if (articles().length > 0) {
        <div class="news-grid" [class.compact-mode]="compact">
          @for (article of articles(); track article.id) {
            <app-news-card
              [article]="article"
              (like)="onLikeArticle($event)"
              (share)="onShareArticle($event)"
            />
          }
        </div>
      }

      <!-- Empty State -->
      @else {
        <div class="empty-state">
          <mat-icon>newspaper</mat-icon>
          <p>{{ emptyMessage }}</p>
        </div>
      }
    </section>
  `,
  styles: [`
    .news-section {
      background: white;
      border-radius: var(--radius-xl, 1rem);
      padding: 1rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    }

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }

    .section-title {
      font-size: 1rem;
      font-weight: 600;
      color: var(--text-primary, #1f2937);
      margin: 0;
    }

    .view-all {
      display: flex;
      align-items: center;
      font-size: 0.875rem;
      color: var(--primary-500, #f97316);
      text-decoration: none;
      font-weight: 500;

      mat-icon {
        font-size: 1.125rem;
        width: 1.125rem;
        height: 1.125rem;
      }

      &:hover {
        text-decoration: underline;
      }
    }

    .loading-state {
      display: flex;
      justify-content: center;
      padding: 2rem;
    }

    .news-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 1rem;

      @media (min-width: 640px) {
        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      }

      &.compact-mode {
        gap: 0.75rem;
      }
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 2rem 1rem;
      text-align: center;

      mat-icon {
        font-size: 2.5rem;
        width: 2.5rem;
        height: 2.5rem;
        color: var(--text-light, #9ca3af);
        margin-bottom: 0.75rem;
      }

      p {
        font-size: 0.875rem;
        color: var(--text-secondary, #6b7280);
        margin: 0;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewsSectionComponent implements OnInit {
  @Input() limit = 3;
  @Input() featured = false;
  @Input() showViewAll = true;
  @Input() compact = false;
  @Input() title = 'Actualités';
  @Input() emptyMessage = 'Aucune actualité pour le moment';

  private newsService = inject(NewsService);
  private tenantService = inject(TenantService);
  private router = inject(Router);

  articles = signal<NewsArticle[]>([]);
  isLoading = signal(true);

  ngOnInit(): void {
    this.loadNews();
  }

  private loadNews(): void {
    // Vérifier si le module news est activé
    if (!this.tenantService.isModuleEnabled('news')) {
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);

    // ✅ Utiliser la bonne méthode selon featured ou non
    if (this.featured) {
      // Utiliser getFeaturedArticles pour les articles mis en avant
      this.newsService.getFeaturedArticles(this.limit).subscribe({
        next: (response) => {
          this.articles.set(response.data || []);
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Error loading featured news:', err);
          this.isLoading.set(false);
        },
      });
    } else {
      // Utiliser getArticles pour la liste normale
      this.newsService.getArticles({
        page: 1,
        limit: this.limit,
      }).subscribe({
        next: (response) => {
          this.articles.set(response.data || []);
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Error loading news:', err);
          this.isLoading.set(false);
        },
      });
    }
  }

  onLikeArticle(articleId: number): void {
    this.newsService.toggleLike(articleId).subscribe({
      next: (response) => {
        // ✅ Utiliser la vraie structure de NewsLikeResponse
        const articles = this.articles();
        const updated = articles.map(a => {
          if (a.id === articleId) {
            return {
              ...a,
              isLiked: response.data.liked,
              stats: {
                ...a.stats,
                likes: response.data.like_count
              }
            };
          }
          return a;
        });
        this.articles.set(updated);
      },
      error: (err) => {
        console.error('Error toggling like:', err);
      },
    });
  }

  onShareArticle(articleId: number): void {
    const article = this.articles().find(a => a.id === articleId);
    if (!article) return;

    const shareData = {
      title: article.title,
      text: article.excerpt || 'Découvrez cet article !',
      url: `${window.location.origin}/news/${article.slug}`,
    };

    if (navigator.share) {
      navigator.share(shareData).catch(console.error);
    } else {
      navigator.clipboard.writeText(shareData.url);
    }
  }
}
