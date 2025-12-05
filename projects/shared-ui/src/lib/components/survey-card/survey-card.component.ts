// ===== projects/shared-ui/src/lib/components/survey-card/survey-card.component.ts =====
// ✅ VERSION AVEC SUPPORT DES IMAGES DE COUVERTURE ET MISE À JOUR COMMENTAIRES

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
import { CommentSheetComponent, CommentSheetResult } from '../comment-sheet/comment-sheet.component';
import { ShareSheetComponent, ShareSheetData } from '../share-sheet/share-sheet.component';
import { PanelSurveyListItem } from '@panel/features/surveys/panel-surveys.service';

export type SurveyCardMode = 'list' | 'featured' | 'compact';

@Component({
  selector: 'app-survey-card',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatRippleModule,
    MatBadgeModule
  ],
  templateUrl: './survey-card.component.html',
  styleUrls: ['./survey-card.component.scss']
})
export class SurveyCardComponent implements OnInit {
  private bottomSheet = inject(MatBottomSheet);
  private socialService = inject(SocialService);
  private toastService = inject(ToastService);

  // Inputs
  @Input({ required: true }) survey!: PanelSurveyListItem;
  @Input() mode: SurveyCardMode = 'list';
  @Input() compact = false;
  @Input() showActions = true;
  @Input() showSocialActions = true;

  // Outputs
  @Output() onStart = new EventEmitter<PanelSurveyListItem>();
  @Output() onContinue = new EventEmitter<PanelSurveyListItem>();
  @Output() onViewResults = new EventEmitter<PanelSurveyListItem>();
  @Output() onLike = new EventEmitter<{ survey: PanelSurveyListItem; liked: boolean }>();
  @Output() onComment = new EventEmitter<PanelSurveyListItem>();
  @Output() onShare = new EventEmitter<PanelSurveyListItem>();

  // Local state
  isLiked = false;
  likeCount = 0;
  commentCount = 0;
  isLiking = false;
  private hasCheckedLikeStatus = false;

  async ngOnInit() {
    // Initialiser les compteurs sociaux
    this.likeCount = this.survey._count?.likes || 0;
    this.commentCount = this.survey._count?.comments || 0;

    // ✅ Vérifier si l'utilisateur a déjà liké
    await this.checkUserLikeStatus();
  }

  /**
   * ✅ Vérifier si l'utilisateur a liké ce sondage
   */
  private async checkUserLikeStatus(): Promise<void> {
    if (this.hasCheckedLikeStatus) return;

    try {
      const response = await this.socialService.checkLikeStatus(
        TargetType.SURVEY,
        this.survey.id
      ).toPromise();

      if (response) {
        this.isLiked = response.isLiked;
        this.hasCheckedLikeStatus = true;
      }
    } catch (error) {
      // Si l'utilisateur n'est pas connecté, ignorer l'erreur
      console.debug('Could not check like status:', error);
      this.isLiked = false;
      this.hasCheckedLikeStatus = true;
    }
  }

  // ============================================
  // ✅ Gestion des erreurs d'image
  // ============================================

  /**
   * Gérer les erreurs de chargement d'image
   * Affiche le placeholder si l'image échoue à charger
   */
  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    const container = img.closest('.card-image');

    if (container) {
      // Ajouter la classe d'erreur pour afficher le fallback CSS
      container.classList.add('image-error');
    }

    // Log pour debug (à retirer en production si besoin)
    console.warn('Image failed to load:', img.src);
  }

  // ============================================
  // Actions principales
  // ============================================

  handlePrimaryAction() {
    console.log('🔍 my_status =', this.survey.my_status);
    console.log('🔍 survey =', this.survey);

    switch (this.survey.my_status) {
      case 'none':
        this.onStart.emit(this.survey);
        break;
      case 'in_progress':
        this.onContinue.emit(this.survey);
        break;
      case 'completed':
        this.onViewResults.emit(this.survey);
        break;
      default:
        // ✅ Si my_status est undefined/null, traiter comme "none"
        console.log('⚠️ my_status non reconnu, traitement comme nouveau sondage');
        this.onStart.emit(this.survey);
        break;
    }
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
        targetType: TargetType.SURVEY,
        targetId: this.survey.id
      }).toPromise();

      // Mettre à jour avec les vraies valeurs du backend
      if (response) {
        this.isLiked = response.liked;
        this.likeCount = response.likeCount;

        this.toastService.success(
          this.isLiked ? '❤️ Ajouté aux favoris' : 'Retiré des favoris'
        );

        this.onLike.emit({ survey: this.survey, liked: this.isLiked });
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
        targetType: TargetType.SURVEY,
        targetId: this.survey.id,
        title: this.survey.title
      },
      panelClass: 'comment-bottom-sheet',
      backdropClass: 'comment-sheet-backdrop'
    });

    // ✅ MODIFIÉ : Gérer à la fois ajouts ET suppressions
    sheetRef.afterDismissed().subscribe((result: CommentSheetResult | undefined) => {
      if (result) {
        // Gérer les ajouts
        if (result.commentAdded && result.commentsAddedCount) {
          this.commentCount += result.commentsAddedCount;
          this.onComment.emit(this.survey);
        }

        // ✅ Gérer les suppressions
        if (result.commentDeleted && result.commentsDeletedCount) {
          this.commentCount = Math.max(0, this.commentCount - result.commentsDeletedCount);
        }

        console.log('📊 Comment count updated:', this.commentCount);
      }
    });
  }

  /**
   * ✅ Ouvrir le bottom sheet de partage sur les réseaux sociaux
   */
  shareSurvey(event: Event): void {
    event.stopPropagation();

    const shareData: ShareSheetData = {
      title: this.survey.title,
      description: this.survey.description || 'Découvrez ce sondage et partagez votre avis !',
      url: `${window.location.origin}/surveys/${this.survey.id}`,
      imageUrl: this.survey.cover_image_url ?? undefined,
      hashtags: ['AfrikSurvey', 'Sondage', this.survey.category?.name || 'Opinion'].filter(Boolean)
    };

    const sheetRef = this.bottomSheet.open(ShareSheetComponent, {
      data: shareData,
      panelClass: 'share-bottom-sheet',
      backdropClass: 'share-sheet-backdrop'
    });

    sheetRef.afterDismissed().subscribe((result) => {
      if (result?.shared) {
        console.log('📤 Shared on:', result.platform);
        this.onShare.emit(this.survey);
      }
    });
  }

  // ============================================
  // Getters utilitaires
  // ============================================

  get primaryButtonText(): string {
    switch (this.survey.my_status) {
      case 'none': return 'COMMENCER';
      case 'in_progress': return 'CONTINUER';
      case 'completed': return 'VOIR RÉSULTATS';
      default: return 'COMMENCER';
    }
  }

  get primaryButtonIcon(): string {
    switch (this.survey.my_status) {
      case 'none': return 'play_arrow';
      case 'in_progress': return 'double_arrow';
      case 'completed': return 'analytics';
      default: return 'play_arrow';
    }
  }

  get statusBadge(): { text: string; class: string } | null {
    const now = new Date();
    const publishedAt = this.survey.published_at ? new Date(this.survey.published_at) : null;
    const expiresAt = this.survey.expires_at ? new Date(this.survey.expires_at) : null;

    // Nouveau (publié il y a moins de 3 jours)
    if (publishedAt && (now.getTime() - publishedAt.getTime()) < 3 * 24 * 60 * 60 * 1000) {
      return { text: '⭐ NOUVEAU', class: 'badge-new' };
    }

    // Expire bientôt (moins de 2 jours)
    if (expiresAt && (expiresAt.getTime() - now.getTime()) < 2 * 24 * 60 * 60 * 1000) {
      return { text: '⏰ EXPIRE BIENTÔT', class: 'badge-expiring' };
    }

    // Populaire (plus de 100 participants)
    if ((this.survey._count?.user_surveys || 0) > 100) {
      return { text: '🔥 POPULAIRE', class: 'badge-popular' };
    }

    return null;
  }

  get categoryIcon(): string {
    // Si la catégorie a déjà un icon dans la BDD, l'utiliser
    if (this.survey.category?.icon) {
      return this.survey.category.icon;
    }

    // Sinon, mapper par key ou name
    const categoryKey = this.survey.category?.key?.toLowerCase() || '';
    const categoryName = this.survey.category?.name?.toLowerCase() || '';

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
      'environnement': '🌍'
    };

    return categoryIcons[categoryKey] || categoryIcons[categoryName] || '📊';
  }

  formatDuration(minutes?: number): string {
    if (!minutes) return '';
    if (minutes < 60) return `${minutes}min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h${mins}m` : `${hours}h`;
  }

  formatNumber(num: number): string {
    if (num < 1000) return num.toString();
    if (num < 1000000) return `${(num / 1000).toFixed(1)}k`;
    return `${(num / 1000000).toFixed(1)}M`;
  }
}
