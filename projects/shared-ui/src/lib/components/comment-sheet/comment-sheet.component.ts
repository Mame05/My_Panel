// ===== projects/shared-ui/src/lib/components/comment-sheet/comment-sheet.component.ts =====

import { Component, Inject, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatBottomSheetRef, MAT_BOTTOM_SHEET_DATA } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatMenuModule } from '@angular/material/menu';
import {
  SocialService,
  Comment,
  CreateCommentDto,
  SortOrder
} from '@services/social/social.service';
import { TargetType } from '@services/social/enums/social.enums';
import { ToastService } from '@services/toast/toast.service';

export interface CommentSheetData {
  targetType: TargetType;
  targetId: number;
  title?: string;
}

// ✅ Interface pour les résultats du bottom sheet
export interface CommentSheetResult {
  commentAdded?: boolean;
  commentDeleted?: boolean;
  commentsAddedCount?: number;
  commentsDeletedCount?: number;
}

// ✅ Option de tri pour l'UI
export interface SortOption {
  value: SortOrder;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-comment-sheet',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatDividerModule,
    MatMenuModule
  ],
  templateUrl: './comment-sheet.component.html',
  styleUrls: ['./comment-sheet.component.scss']
})
export class CommentSheetComponent implements OnInit {
  private socialService = inject(SocialService);
  private toastService = inject(ToastService);
  private bottomSheetRef = inject(MatBottomSheetRef<CommentSheetComponent>);

  // Signals pour la réactivité
  comments = signal<Comment[]>([]);
  isLoading = signal(false);
  isSubmitting = signal(false);
  newCommentText = signal('');

  // ✅ Tracker les modifications pour notifier le parent
  private commentsAddedCount = 0;
  private commentsDeletedCount = 0;

  // Emojis rapides
  quickEmojis = ['😊', '👍', '🔥', '💯', '❤️', '🎯', '😂', '🤔'];

  // ✅ Toggle emoji picker
  showEmojis = false;

  // ✅ Options de tri (utilisant SortOrder du service)
  sortOptions: SortOption[] = [
    { value: SortOrder.NEWEST, label: 'Plus récents', icon: 'schedule' },
    { value: SortOrder.OLDEST, label: 'Plus anciens', icon: 'history' },
    { value: SortOrder.MOST_LIKED, label: 'Plus likés', icon: 'favorite' },
    { value: SortOrder.TRENDING, label: 'Tendance', icon: 'trending_up' }
  ];

  currentSort: SortOrder = SortOrder.NEWEST;

  // Pagination
  currentPage = 0;
  hasMore = true;

  constructor(
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: CommentSheetData
  ) {}

  ngOnInit() {
    this.loadComments();
  }

  // ============================================
  // Chargement des commentaires
  // ============================================

  // ✅ Getters pour le tri actuel
  get currentSortLabel(): string {
    return this.sortOptions.find(o => o.value === this.currentSort)?.label || 'Trier';
  }

  get currentSortIcon(): string {
    return this.sortOptions.find(o => o.value === this.currentSort)?.icon || 'sort';
  }

  /**
   * ✅ Changer l'ordre de tri
   */
  changeSort(sortType: SortOrder): void {
    if (this.currentSort === sortType) return;

    this.currentSort = sortType;
    this.currentPage = 0;
    this.hasMore = true;
    this.comments.set([]); // Reset les commentaires
    this.loadComments(); // Recharger avec le nouveau tri
  }

  async loadComments(loadMore = false) {
    if (this.isLoading() || (!loadMore && this.comments().length > 0)) return;

    this.isLoading.set(true);

    try {
      console.log('🔍 Loading comments for:', {
        targetType: this.data.targetType,
        targetId: this.data.targetId,
        limit: 20,
        offset: loadMore ? this.comments().length : 0
      });

      const response = await this.socialService.getComments(
        this.data.targetType,
        this.data.targetId,
        {
          sort: this.currentSort,
          limit: 20,
          offset: loadMore ? this.comments().length : 0,
          includeReplies: true
        }
      ).toPromise();

      console.log('📦 Comments response:', response);

      if (response) {
        if (loadMore) {
          this.comments.update(current => [...current, ...response.comments]);
        } else {
          this.comments.set(response.comments);
        }

        this.hasMore = response.hasMore;
        this.currentPage++;

        console.log('✅ Comments loaded:', {
          count: response.comments.length,
          total: response.total,
          hasMore: response.hasMore
        });
      }
    } catch (error) {
      console.error('❌ Error loading comments:', error);
      this.toastService.error('Erreur lors du chargement des commentaires');
    } finally {
      this.isLoading.set(false);
    }
  }

  // ============================================
  // Création de commentaire
  // ============================================

  async submitComment() {
    const content = this.newCommentText().trim();

    if (!content || this.isSubmitting()) return;

    if (content.length > 500) {
      this.toastService.warning('Le commentaire ne peut pas dépasser 500 caractères');
      return;
    }

    this.isSubmitting.set(true);

    try {
      const commentData: CreateCommentDto = {
        content,
        targetType: this.data.targetType,
        targetId: this.data.targetId
      };

      const newComment = await this.socialService.createComment(commentData).toPromise();

      if (newComment) {
        // Optimistic UI : ajouter le commentaire immédiatement
        this.comments.update(current => [newComment, ...current]);
        this.newCommentText.set('');
        this.toastService.success('✓ Commentaire publié (+5 XP)');

        // ✅ Incrémenter le compteur d'ajouts
        this.commentsAddedCount++;
      }
    } catch (error) {
      console.error('Error creating comment:', error);
      this.toastService.error('Erreur lors de la publication du commentaire');
    } finally {
      this.isSubmitting.set(false);
    }
  }

  // ============================================
  // Actions sur les commentaires
  // ============================================

  async toggleCommentLike(comment: Comment) {
    try {
      const response = await this.socialService.toggleLike({
        targetType: TargetType.COMMENT,
        targetId: comment.id
      }).toPromise();

      if (response) {
        // Mettre à jour le commentaire localement
        this.comments.update(current =>
          current.map(c =>
            c.id === comment.id
              ? { ...c, isLikedByUser: response.liked, like_count: response.likeCount }
              : c
          )
        );
      }
    } catch (error) {
      console.error('Error toggling comment like:', error);
    }
  }

  // ============================================
  // Gestion de la touche Entrée
  // ============================================

  handleEnterKey(event: KeyboardEvent): void {
    if (!event.shiftKey) {
      event.preventDefault();
      this.submitComment();
    }
  }

  async deleteComment(commentId: number) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce commentaire ?')) return;

    try {
      await this.socialService.deleteComment(commentId).toPromise();

      this.comments.update(current => current.filter(c => c.id !== commentId));
      this.toastService.success('Commentaire supprimé');

      // ✅ Incrémenter le compteur de suppressions
      this.commentsDeletedCount++;
    } catch (error) {
      console.error('Error deleting comment:', error);
      this.toastService.error('Erreur lors de la suppression');
    }
  }

  // ============================================
  // Emoji picker
  // ============================================

  addEmoji(emoji: string) {
    this.newCommentText.update(current => current + emoji);
    this.showEmojis = false; // Fermer après sélection
  }

  // ============================================
  // Auto-resize du textarea
  // ============================================

  autoResize(event: Event): void {
    const textarea = event.target as HTMLTextAreaElement;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 80) + 'px';
  }

  // ============================================
  // Utilitaires
  // ============================================

  get characterCount(): number {
    return this.newCommentText().length;
  }

  get canSubmit(): boolean {
    return this.newCommentText().trim().length > 0
      && this.newCommentText().length <= 500
      && !this.isSubmitting();
  }

  getRelativeTime(dateString: string): string {
    return this.socialService.getRelativeTime(dateString);
  }

  getAuthorInitials(comment: Comment): string {
    const name = comment.author.name || 'U';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }

  // ✅ MODIFIÉ : Fermer avec les informations de modification
  close() {
    const result: CommentSheetResult = {};

    // Indiquer s'il y a eu des modifications
    if (this.commentsAddedCount > 0) {
      result.commentAdded = true;
      result.commentsAddedCount = this.commentsAddedCount;
    }

    if (this.commentsDeletedCount > 0) {
      result.commentDeleted = true;
      result.commentsDeletedCount = this.commentsDeletedCount;
    }

    // Fermer avec le résultat (même si vide)
    this.bottomSheetRef.dismiss(
      Object.keys(result).length > 0 ? result : undefined
    );
  }
}
