// ===== projects/shared-ui/src/lib/components/analysis-card/analysis-card.component.ts =====

import { Component, Input, Output, EventEmitter, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatRippleModule } from '@angular/material/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatBottomSheet } from '@angular/material/bottom-sheet';

import { SocialService } from '@services/social/social.service';
import { TargetType } from '@services/social/enums/social.enums';
import { ToastService } from '@services/toast/toast.service';
import { CommentSheetComponent } from '../comment-sheet/comment-sheet.component';

export interface AnalysisCardData {
  id: number;
  title: string;

  content: string;
  isPublished: boolean;
  aiGenerated: boolean;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  popularityScore: number;
  trendingScore: number;
  createdAt: Date | string;
  updatedAt: Date | string;
  publishedAt?: Date | string | null;
  survey?: {
    id: number;
    title: string;

    // ✅ CORRIGER EN camelCase (comme l'API)
    coverImageUrl?: string | null;
    coverImagePublicId?: string | null;
    coverImageMetadata?: {
      width: number;
      height: number;
      format: string;
      size: number;
      uploadedAt: string;
    } | null;

    category?: {
      id: number;
      name: string;
      icon?: string;
      color?: string;
    };
  };
}

export type AnalysisCardMode = 'list' | 'grid' | 'compact';

@Component({
  selector: 'app-analysis-card',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatRippleModule,
    MatBadgeModule
  ],
  templateUrl: './analysis-card.component.html',
  styleUrls: ['./analysis-card.component.scss']
})
export class AnalysisCardComponent implements OnInit {
  private bottomSheet = inject(MatBottomSheet);
  private socialService = inject(SocialService);
  private toastService = inject(ToastService);

  // Inputs
  @Input({ required: true }) analysis!: AnalysisCardData;
  @Input() mode: AnalysisCardMode = 'grid';
  @Input() compact = false;
  @Input() showActions = true;
  @Input() showSocialActions = true;

  // Outputs
  @Output() onRead = new EventEmitter<AnalysisCardData>();
  @Output() onLike = new EventEmitter<{ analysis: AnalysisCardData; liked: boolean }>();
  @Output() onComment = new EventEmitter<AnalysisCardData>();
  @Output() onShare = new EventEmitter<AnalysisCardData>();

  // Local state
  isLiked = false;
  likeCount = 0;
  commentCount = 0;
  shareCount = 0;
  isLiking = false;
  private hasCheckedLikeStatus = false;

  async ngOnInit() {
    // Initialiser les compteurs sociaux
    this.likeCount = this.analysis.likeCount || 0;
    this.commentCount = this.analysis.commentCount || 0;
    this.shareCount = this.analysis.shareCount || 0;

    // ✅ Vérifier si l'utilisateur a déjà liké
    await this.checkUserLikeStatus();

  }

  /**
   * ✅ Vérifier si l'utilisateur a liké cette analyse
   */
  private async checkUserLikeStatus(): Promise<void> {
    if (this.hasCheckedLikeStatus) return;

    try {
      const response = await this.socialService.checkLikeStatus(
        TargetType.SURVEY_ANALYSIS,
        this.analysis.id
      ).toPromise();

      if (response) {
        this.isLiked = response.isLiked;
        this.hasCheckedLikeStatus = true;
      }
    } catch (error) {
      console.debug('Could not check like status:', error);
      this.isLiked = false;
      this.hasCheckedLikeStatus = true;
    }
  }



  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    const container = img.closest('.card-image');
    if (container) {
      container.classList.add('image-error');
    }
    console.warn('Survey image failed to load:', img.src);
  }




  // ============================================
  // Actions principales
  // ============================================

  handleRead() {
    this.onRead.emit(this.analysis);
  }

  // ============================================
  // Actions sociales
  // ============================================

  async toggleLike(event: Event) {
    event.stopPropagation();

    if (this.isLiking) return;

    this.isLiking = true;
    const previousState = this.isLiked;
    const previousCount = this.likeCount;

    // Optimistic UI
    this.isLiked = !this.isLiked;
    this.likeCount += this.isLiked ? 1 : -1;

    try {
      const response = await this.socialService.toggleLike({
        targetType: TargetType.SURVEY_ANALYSIS,
        targetId: this.analysis.id
      }).toPromise();

      if (response) {
        this.isLiked = response.liked;
        this.likeCount = response.likeCount;

        this.toastService.success(
          this.isLiked ? '❤️ Analyse ajoutée aux favoris' : 'Retiré des favoris'
        );

        this.onLike.emit({ analysis: this.analysis, liked: this.isLiked });
      }
    } catch (error) {
      // Rollback en cas d'erreur
      this.isLiked = previousState;
      this.likeCount = previousCount;
      this.toastService.error('Erreur lors de l\'ajout aux favoris');
      console.error('Error toggling like:', error);
    } finally {
      this.isLiking = false;
    }
  }

  openComments(event: Event) {
    event.stopPropagation();

    const sheetRef = this.bottomSheet.open(CommentSheetComponent, {
      data: {
        targetType: TargetType.SURVEY_ANALYSIS,
        targetId: this.analysis.id,
        title: this.analysis.title
      },
      panelClass: 'comment-bottom-sheet',
      backdropClass: 'comment-sheet-backdrop'
    });

    sheetRef.afterDismissed().subscribe((result) => {
      if (result?.commentAdded) {
        this.commentCount++;
        this.onComment.emit(this.analysis);
      }
    });
  }

  async shareAnalysis(event: Event) {
    event.stopPropagation();

    const excerpt = this.getExcerpt();
    const shareData = {
      title: this.analysis.title,
      text: excerpt || 'Découvrez cette analyse de sondage !',
      url: `${window.location.origin}/analyses/${this.analysis.id}`
    };

    try {
      if (navigator.share) {
        // Native Web Share API (mobile)
        await navigator.share(shareData);
        this.shareCount++;
        this.toastService.success('🔗 Analyse partagée');
      } else {
        // Fallback: copier le lien
        await navigator.clipboard.writeText(shareData.url);
        this.toastService.success('🔗 Lien copié !');
      }

      this.onShare.emit(this.analysis);
    } catch (error) {
      if ((error as any).name !== 'AbortError') {
        console.error('Error sharing:', error);
      }
    }
  }

  // ============================================
  // Getters utilitaires
  // ============================================

  get statusBadge(): { text: string; class: string } | null {
    const now = new Date();
    const publishedAt = this.analysis.publishedAt ? new Date(this.analysis.publishedAt) : null;

    // Nouveau (publié il y a moins de 3 jours)
    if (publishedAt && (now.getTime() - publishedAt.getTime()) < 3 * 24 * 60 * 60 * 1000) {
      return { text: '⭐ NOUVEAU', class: 'badge-new' };
    }

    // Tendance (score trending élevé)
    if (this.analysis.trendingScore > 20) {
      return { text: '🔥 TENDANCE', class: 'badge-trending' };
    }

    // Populaire (plus de 100 vues)
    if (this.analysis.viewCount > 100) {
      return { text: '💎 POPULAIRE', class: 'badge-popular' };
    }

    return null;
  }

  get categoryIcon(): string {
    // Utiliser l'icône de la catégorie du sondage
    if (this.analysis.survey?.category?.icon) {
      return this.analysis.survey.category.icon;
    }

    // Mapper par nom de catégorie
    const categoryName = this.analysis.survey?.category?.name?.toLowerCase() || '';

    const categoryIcons: Record<string, string> = {
      'tech': '💻',
      'technology': '💻',
      'technologie': '💻',
      'health': '🏥',
      'santé': '🏥',
      'sante': '🏥',
      'education': '📚',
      'éducation': '📚',
      'finance': '💰',
      'entertainment': '🎬',
      'divertissement': '🎬',
      'sports': '⚽',
      'sport': '⚽',
      'food': '🍔',
      'alimentation': '🍔',
      'travel': '✈️',
      'voyage': '✈️',
      'politics': '🏛️',
      'politique': '🏛️',
      'environment': '🌍',
      'environnement': '🌍',
      'lifestyle': '🎨',
      'société': '👥',
      'societe': '👥'
    };

    return categoryIcons[categoryName] || '📊';
  }

  getExcerpt(maxLength: number = 150): string {
    if (!this.analysis.content) return '';

    // Nettoyer le markdown
    let text = this.analysis.content
      .replace(/[#*\-_]/g, '')  // Enlever les marqueurs markdown
      .replace(/\n/g, ' ')       // Remplacer les retours ligne
      .trim();

    if (text.length <= maxLength) return text;

    return text.substring(0, maxLength).trim() + '...';
  }

  formatNumber(num: number): string {
    if (num < 1000) return num.toString();
    if (num < 1000000) return `${(num / 1000).toFixed(1)}k`;
    return `${(num / 1000000).toFixed(1)}M`;
  }

  formatDate(date: Date | string | null | undefined): string {
    if (!date) return '';

    const now = new Date();
    const analysisDate = new Date(date);
    const diffMs = now.getTime() - analysisDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays < 7) return `Il y a ${diffDays}j`;

    return analysisDate.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  get engagementRate(): number {
    if (!this.analysis.viewCount || this.analysis.viewCount === 0) return 0;
    const totalEngagement = this.likeCount + this.commentCount + this.shareCount;
    return Math.round((totalEngagement / this.analysis.viewCount) * 100);
  }
}
