// ===== projects/shared-ui/src/lib/components/comment-sheet/comment-sheet.component.ts =====

import { Component, Inject, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatBottomSheetRef, MAT_BOTTOM_SHEET_DATA } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import {
  SocialService,
  Comment,
  CreateCommentDto
} from '@services/social/social.service';
import { TargetType } from '@services/social/enums/social.enums';
import { ToastService } from '@services/toast/toast.service';

export interface CommentSheetData {
  targetType: TargetType;
  targetId: number;
  title?: string;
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
    MatDividerModule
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

  // Emojis rapides
  quickEmojis = ['😊', '👍', '🔥', '💯', '❤️', '🎯'];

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

  async loadComments(loadMore = false) {
    if (this.isLoading() || (!loadMore && this.comments().length > 0)) return;

    this.isLoading.set(true);

    try {
      // ✅ DEBUG: Log pour voir ce qui est envoyé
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
          sort: 'newest' as any,
          limit: 20,
          offset: loadMore ? this.comments().length : 0,
          includeReplies: true
        }
      ).toPromise();

      // ✅ DEBUG: Log de la réponse
      console.log('📦 Comments response:', response);

      if (response) {
        if (loadMore) {
          this.comments.update(current => [...current, ...response.comments]);
        } else {
          this.comments.set(response.comments);
        }

        this.hasMore = response.hasMore;
        this.currentPage++;

        // ✅ DEBUG: Log final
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

        // Informer le parent qu'un commentaire a été ajouté
        this.bottomSheetRef.dismiss({ commentAdded: true });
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
    } catch (error) {
      console.error('Error deleting comment:', error);
      this.toastService.error('Erreur lors de la suppression');
    }
  }

  // ============================================
  // Emoji picker
  // ============================================

  addEmoji(emoji: string) {
    this.newCommentText.update(current => current + emoji + ' ');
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

  close() {
    this.bottomSheetRef.dismiss();
  }
}
