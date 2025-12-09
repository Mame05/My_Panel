// src/app/features/news/components/news-card/news-card.component.ts
// ================================================================
// NEWS CARD - Composant réutilisable
// ✅ CORRIGÉ: Couleurs dynamiques basées sur le thème tenant
// ================================================================

import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatRippleModule } from '@angular/material/core';
import { NewsArticle } from '@services/news';

@Component({
  selector: 'app-news-card',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatRippleModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-card class="news-card" [class.featured]="article.featured" matRipple>
      <!-- Image de couverture -->
      @if (article.coverImage?.url) {
        <div class="card-image" [routerLink]="['/news', article.slug]">
          <img [src]="article.coverImage?.url" [alt]="article.title" loading="lazy">
          @if (article.featured) {
            <span class="featured-badge">
              <mat-icon>star</mat-icon>
              À la une
            </span>
          }
        </div>
      }

      <mat-card-content>
        <!-- Catégorie & Date -->
        <div class="meta-row">
          @if (article.category) {
            <mat-chip class="category-chip">{{ article.category }}</mat-chip>
          }
          <span class="date">{{ article.publishedAt | date:'dd MMM yyyy' }}</span>
        </div>

        <!-- Titre -->
        <h3 class="title" [routerLink]="['/news', article.slug]">
          {{ article.title }}
        </h3>

        <!-- Extrait -->
        @if (article.excerpt) {
          <p class="excerpt">{{ article.excerpt }}</p>
        }

        <!-- Auteur -->
        <div class="author-row">
          <div class="author">
            @if (article.author.avatar) {
              <img [src]="article.author.avatar" [alt]="article.author.name" class="avatar">
            } @else {
              <div class="avatar-placeholder">
                {{ article.author.name.charAt(0) }}
              </div>
            }
            <span class="author-name">{{ article.author.name }}</span>
          </div>
        </div>
      </mat-card-content>

      <!-- Actions -->
      <mat-card-actions class="card-actions">
        <div class="stats">
          <button mat-icon-button
                  [class.liked]="article.isLiked"
                  (click)="onLike($event)">
            <mat-icon>{{ article.isLiked ? 'favorite' : 'favorite_border' }}</mat-icon>
          </button>
          <span class="count">{{ article.stats.likes }}</span>

          <mat-icon class="stat-icon">visibility</mat-icon>
          <span class="count">{{ article.stats.views }}</span>

          @if (article.stats.comments > 0) {
            <mat-icon class="stat-icon">comment</mat-icon>
            <span class="count">{{ article.stats.comments }}</span>
          }
        </div>

        <button mat-icon-button (click)="onShare($event)" aria-label="Partager">
          <mat-icon>share</mat-icon>
        </button>
      </mat-card-actions>
    </mat-card>
  `,
  styles: [`
    .news-card {
      height: 100%;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      cursor: pointer;

      &:hover {
        transform: translateY(-4px);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
      }

      /* ✅ Bordure tenant-aware */
      &.featured {
        border: 2px solid var(--primary-color, #f97316);
      }
    }

    .card-image {
      position: relative;
      width: 100%;
      height: 180px;
      overflow: hidden;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform 0.3s ease;
      }

      &:hover img {
        transform: scale(1.05);
      }

      /* ✅ Badge tenant-aware */
      .featured-badge {
        position: absolute;
        top: 12px;
        left: 12px;
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 4px 10px;
        background: var(--primary-color, #f97316);
        color: white;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 500;

        mat-icon {
          font-size: 14px;
          width: 14px;
          height: 14px;
        }
      }
    }

    mat-card-content {
      flex: 1;
      padding: 16px;
    }

    .meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;

      /* ✅ Chip tenant-aware */
      .category-chip {
        font-size: 11px;
        min-height: 24px;
        padding: 0 10px;
        background-color: var(--primary-light, rgba(249, 115, 22, 0.15)) !important;
        color: var(--primary-dark, #c2410c) !important;
      }

      .date {
        font-size: 12px;
        color: var(--text-secondary, #666);
      }
    }

    .title {
      font-size: 16px;
      font-weight: 600;
      line-height: 1.4;
      margin: 0 0 8px 0;
      color: var(--text-primary, #1a1a1a);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      cursor: pointer;

      /* ✅ Hover tenant-aware */
      &:hover {
        color: var(--primary-color, #f97316);
      }
    }

    .excerpt {
      font-size: 14px;
      color: var(--text-secondary, #666);
      line-height: 1.5;
      margin: 0;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .author-row {
      display: flex;
      align-items: center;
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid var(--border-color, #eee);

      .author {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .avatar, .avatar-placeholder {
        width: 28px;
        height: 28px;
        border-radius: 50%;
      }

      .avatar {
        object-fit: cover;
      }

      /* ✅ Avatar placeholder tenant-aware */
      .avatar-placeholder {
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--primary-color, #f97316);
        color: white;
        font-size: 12px;
        font-weight: 600;
      }

      .author-name {
        font-size: 13px;
        font-weight: 500;
        color: var(--text-primary, #1a1a1a);
      }
    }

    .card-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 16px;
      border-top: 1px solid var(--border-color, #eee);
      margin: 0;

      .stats {
        display: flex;
        align-items: center;
        gap: 4px;

        button {
          /* ✅ Like button tenant-aware */
          &.liked {
            color: var(--error-color, #ef4444);
          }
        }

        .stat-icon {
          font-size: 18px;
          width: 18px;
          height: 18px;
          color: var(--text-secondary, #666);
          margin-left: 8px;
        }

        .count {
          font-size: 13px;
          color: var(--text-secondary, #666);
        }
      }

      /* ✅ Share button hover tenant-aware */
      button:hover {
        color: var(--primary-color, #f97316);
      }
    }

    /* Mode compact pour listes */
    :host-context(.compact-mode) {
      .card-image {
        height: 120px;
      }

      .title {
        font-size: 14px;
      }

      .excerpt {
        -webkit-line-clamp: 2;
      }
    }
  `]
})
export class NewsCardComponent {
  @Input({ required: true }) article!: NewsArticle;
  @Output() like = new EventEmitter<number>();
  @Output() share = new EventEmitter<number>();

  onLike(event: Event): void {
    event.stopPropagation();
    this.like.emit(this.article.id);
  }

  onShare(event: Event): void {
    event.stopPropagation();
    this.share.emit(this.article.id);
  }
}
