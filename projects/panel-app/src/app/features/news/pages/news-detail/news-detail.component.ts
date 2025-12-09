// src/app/features/news/pages/news-detail/news-detail.component.ts

import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import {NewsService} from '@services/news/news.service';
import {NewsArticle} from '@services/news';

@Component({
  selector: 'app-news-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatDividerModule,
    MatSnackBarModule,
  ],
  template: `
    <!-- Header -->
    <mat-toolbar class="detail-header">
      <button mat-icon-button (click)="goBack()">
        <mat-icon>arrow_back</mat-icon>
      </button>
      <span class="spacer"></span>
      <button mat-icon-button (click)="onShare()">
        <mat-icon>share</mat-icon>
      </button>
    </mat-toolbar>

    @if (newsService.loading()) {
      <div class="loading-state">
        <mat-spinner diameter="40"></mat-spinner>
        <p>Chargement de l'article...</p>
      </div>
    } @else if (article(); as art) {
      <article class="news-detail">
        <!-- Cover Image -->
        @if (art.coverImage?.url) {
          <div class="cover-image">
            <img [src]="art.coverImage?.url" [alt]="art.title">
            @if (art.featured) {
              <span class="featured-badge">
                <mat-icon>star</mat-icon>
                À la une
              </span>
            }
          </div>
        }

        <div class="content-wrapper">
          <!-- Meta -->
          <div class="meta">
            @if (art.category) {
              <mat-chip class="category">{{ art.category }}</mat-chip>
            }
            <span class="date">
              <mat-icon>schedule</mat-icon>
              {{ art.publishedAt | date:'dd MMMM yyyy à HH:mm' }}
            </span>
          </div>

          <!-- Title -->
          <h1 class="title">{{ art.title }}</h1>

          <!-- Author -->
          <div class="author-section">
            @if (art.author.avatar) {
              <img [src]="art.author.avatar" [alt]="art.author.name" class="avatar">
            } @else {
              <div class="avatar-placeholder">
                {{ art.author.name.charAt(0) }}
              </div>
            }
            <div class="author-info">
              <span class="author-name">{{ art.author.name }}</span>
              <span class="reading-time">
                <mat-icon>menu_book</mat-icon>
                {{ estimatedReadTime(art.content) }} min de lecture
              </span>
            </div>
          </div>

          <mat-divider></mat-divider>

          <!-- Content -->
          <div class="article-content" [innerHTML]="art.content"></div>

          <!-- Tags -->
          @if (art.tags && art.tags.length > 0) {
            <div class="tags-section">
              <mat-icon>local_offer</mat-icon>
              @for (tag of art.tags; track tag) {
                <mat-chip>{{ tag }}</mat-chip>
              }
            </div>
          }

          <mat-divider></mat-divider>

          <!-- Stats & Actions -->
          <div class="actions-section">
            <div class="stats">
              <div class="stat">
                <mat-icon>visibility</mat-icon>
                <span>{{ art.stats.views }} vues</span>
              </div>
              <div class="stat">
                <mat-icon>favorite</mat-icon>
                <span>{{ art.stats.likes }} j'aime</span>
              </div>
              @if (art.stats.comments > 0) {
                <div class="stat">
                  <mat-icon>comment</mat-icon>
                  <span>{{ art.stats.comments }} commentaires</span>
                </div>
              }
            </div>

            <div class="action-buttons">
              <button
                mat-fab
                extended
                [color]="art.isLiked ? 'warn' : 'primary'"
                (click)="onLike()">
                <mat-icon>{{ art.isLiked ? 'favorite' : 'favorite_border' }}</mat-icon>
                {{ art.isLiked ? 'Aimé' : 'J\'aime' }}
              </button>

              <button mat-fab extended color="accent" (click)="onShare()">
                <mat-icon>share</mat-icon>
                Partager
              </button>
            </div>
          </div>
        </div>
      </article>

      <!-- Related Articles -->
      @if (relatedArticles().length > 0) {
        <section class="related-section">
          <h2>Articles similaires</h2>
          <div class="related-grid">
            @for (related of relatedArticles(); track related.id) {
              <a [routerLink]="['/news', related.slug]" class="related-card">
                @if (related.coverImage?.url) {
                  <img [src]="related.coverImage?.url" [alt]="related.title">
                }
                <div class="related-info">
                  <h3>{{ related.title }}</h3>
                  <span class="related-date">{{ related.publishedAt | date:'dd MMM yyyy' }}</span>
                </div>
              </a>
            }
          </div>
        </section>
      }
    } @else {
      <div class="error-state">
        <mat-icon>error_outline</mat-icon>
        <h3>Article introuvable</h3>
        <p>Cet article n'existe pas ou a été supprimé.</p>
        <button mat-stroked-button routerLink="/news">
          <mat-icon>arrow_back</mat-icon>
          Retour aux actualités
        </button>
      </div>
    }
  `,
  styles: [`
    .detail-header {
      position: sticky;
      top: 0;
      z-index: 100;
      background: white;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);

      .spacer {
        flex: 1;
      }
    }

    .loading-state, .error-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 50vh;
      text-align: center;
      padding: 24px;

      mat-icon {
        font-size: 64px;
        width: 64px;
        height: 64px;
        color: var(--text-secondary, #999);
        margin-bottom: 16px;
      }

      h3 {
        margin: 0 0 8px 0;
        font-size: 20px;
      }

      p {
        margin: 0 0 24px 0;
        color: var(--text-secondary, #666);
      }
    }

    .news-detail {
      min-height: 100vh;
      background: white;
      padding-bottom: 100px;
    }

    .cover-image {
      position: relative;
      width: 100%;
      height: 250px;
      overflow: hidden;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .featured-badge {
        position: absolute;
        top: 16px;
        left: 16px;
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 6px 12px;
        background: var(--primary-color, #f97316);
        color: white;
        border-radius: 20px;
        font-size: 13px;
        font-weight: 500;

        mat-icon {
          font-size: 16px;
          width: 16px;
          height: 16px;
        }
      }
    }

    .content-wrapper {
      padding: 20px 16px;
      max-width: 800px;
      margin: 0 auto;
    }

    .meta {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 12px;

      .category {
        font-size: 12px;
      }

      .date {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 13px;
        color: var(--text-secondary, #666);

        mat-icon {
          font-size: 16px;
          width: 16px;
          height: 16px;
        }
      }
    }

    .title {
      font-size: 24px;
      font-weight: 700;
      line-height: 1.3;
      margin: 0 0 16px 0;
      color: var(--text-primary, #1a1a1a);
    }

    .author-section {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 20px;

      .avatar, .avatar-placeholder {
        width: 48px;
        height: 48px;
        border-radius: 50%;
      }

      .avatar {
        object-fit: cover;
      }

      .avatar-placeholder {
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--primary-color, #f97316);
        color: white;
        font-size: 18px;
        font-weight: 600;
      }

      .author-info {
        display: flex;
        flex-direction: column;
        gap: 4px;

        .author-name {
          font-size: 15px;
          font-weight: 600;
          color: var(--text-primary, #1a1a1a);
        }

        .reading-time {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 13px;
          color: var(--text-secondary, #666);

          mat-icon {
            font-size: 14px;
            width: 14px;
            height: 14px;
          }
        }
      }
    }

    .article-content {
      padding: 20px 0;
      font-size: 16px;
      line-height: 1.8;
      color: var(--text-primary, #333);

      ::ng-deep {
        h2, h3, h4 {
          margin: 24px 0 12px 0;
          font-weight: 600;
        }

        p {
          margin: 0 0 16px 0;
        }

        img {
          max-width: 100%;
          height: auto;
          border-radius: 8px;
          margin: 16px 0;
        }

        ul, ol {
          margin: 0 0 16px 0;
          padding-left: 24px;
        }

        blockquote {
          margin: 16px 0;
          padding: 16px 20px;
          border-left: 4px solid var(--primary-color, #f97316);
          background: var(--background-color, #f9f9f9);
          font-style: italic;
        }

        a {
          color: var(--primary-color, #f97316);
          text-decoration: none;

          &:hover {
            text-decoration: underline;
          }
        }
      }
    }

    .tags-section {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      padding: 16px 0;

      mat-icon {
        color: var(--text-secondary, #666);
      }

      mat-chip {
        font-size: 12px;
      }
    }

    .actions-section {
      padding: 20px 0;

      .stats {
        display: flex;
        gap: 24px;
        margin-bottom: 20px;

        .stat {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 14px;
          color: var(--text-secondary, #666);

          mat-icon {
            font-size: 18px;
            width: 18px;
            height: 18px;
          }
        }
      }

      .action-buttons {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;

        button {
          flex: 1;
          min-width: 140px;
        }
      }
    }

    /* Related Articles */
    .related-section {
      padding: 24px 16px;
      background: var(--background-color, #f5f5f5);

      h2 {
        font-size: 18px;
        font-weight: 600;
        margin: 0 0 16px 0;
      }

      .related-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
        gap: 16px;
      }

      .related-card {
        display: block;
        background: white;
        border-radius: 12px;
        overflow: hidden;
        text-decoration: none;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
        transition: transform 0.2s ease;

        &:hover {
          transform: translateY(-4px);
        }

        img {
          width: 100%;
          height: 120px;
          object-fit: cover;
        }

        .related-info {
          padding: 12px;

          h3 {
            font-size: 14px;
            font-weight: 600;
            margin: 0 0 4px 0;
            color: var(--text-primary, #1a1a1a);
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }

          .related-date {
            font-size: 12px;
            color: var(--text-secondary, #666);
          }
        }
      }
    }

    /* Responsive */
    @media (min-width: 768px) {
      .cover-image {
        height: 400px;
      }

      .title {
        font-size: 32px;
      }
    }
  `]
})
export class NewsDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  newsService = inject(NewsService);

  article = this.newsService.currentArticle;
  relatedArticles = signal<NewsArticle[]>([]);

  ngOnInit(): void {
    // Écouter les changements de route (paramètre slug)
    this.route.paramMap.subscribe(params => {
      const slug = params.get('slug');
      if (slug) {
        this.loadArticle(slug);
      }
    });
  }

  private loadArticle(slug: string): void {
    this.newsService.getArticleBySlug(slug).subscribe({
      next: () => {
        // Charger articles similaires basés sur la catégorie
        const category = this.article()?.category;
        if (category) {
          this.loadRelatedArticles(category);
        }
      },
      error: () => {
        // Géré par le service
      }
    });
  }

  private loadRelatedArticles(category: string): void {
    this.newsService.getArticles({
      category,
      limit: 4,
      page: 1
    }).subscribe(response => {
      // Exclure l'article courant
      const currentId = this.article()?.id;
      this.relatedArticles.set(
        response.data.filter(a => a.id !== currentId).slice(0, 3)
      );
    });
  }

  estimatedReadTime(content: string): number {
    // Moyenne de 200 mots par minute
    const wordsPerMinute = 200;
    const text = content.replace(/<[^>]*>/g, ''); // Strip HTML
    const wordCount = text.split(/\s+/).length;
    return Math.max(1, Math.ceil(wordCount / wordsPerMinute));
  }

  goBack(): void {
    this.router.navigate(['/news']);
  }

  onLike(): void {
    const art = this.article();
    if (art) {
      this.newsService.toggleLike(art.id).subscribe({
        next: (response) => {
          const message = response.data.liked ? 'Article aimé !' : 'Like retiré';
          this.snackBar.open(message, '', { duration: 2000 });
        }
      });
    }
  }

  onShare(): void {
    const art = this.article();
    if (!art) return;

    const shareData = {
      title: art.title,
      text: art.excerpt || '',
      url: window.location.href,
    };

    if (navigator.share) {
      navigator.share(shareData);
    } else {
      // Fallback: copier le lien
      navigator.clipboard.writeText(window.location.href);
      this.snackBar.open('Lien copié !', '', { duration: 2000 });
    }
  }
}
