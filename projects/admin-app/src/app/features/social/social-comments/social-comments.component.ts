// ================================================================
// SOCIAL COMMENTS COMPONENT - INTERFACE MODERNE COMPLÈTE
// ================================================================
// Fichier: projects/admin-app/src/app/features/social/social-comments/social-comments.component.ts

import {ChangeDetectionStrategy, Component, computed, inject, OnDestroy, OnInit, signal} from '@angular/core';
import {CommonModule} from '@angular/common';
import {Router, RouterModule} from '@angular/router';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {MatCardModule} from '@angular/material/card';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatInputModule} from '@angular/material/input';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatSelectModule} from '@angular/material/select';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatChipsModule} from '@angular/material/chips';
import {MatMenuModule} from '@angular/material/menu';
import {MatTableModule} from '@angular/material/table';
import {MatSortModule} from '@angular/material/sort';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatSlideToggleModule} from '@angular/material/slide-toggle';
import {MatButtonToggleModule} from '@angular/material/button-toggle';
import {MatDividerModule} from '@angular/material/divider';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatSnackBar} from '@angular/material/snack-bar';
import {Subject, takeUntil} from 'rxjs';

import {
  Author,
  Comment,
  SocialService,
  TargetType
} from '../../../../../../shared-services/src/lib/social/social.service';

import {MatRippleModule} from '@angular/material/core';

@Component({
  selector: 'admin-social-comments',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatCheckboxModule,
    MatChipsModule,
    MatMenuModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatSlideToggleModule,
    MatButtonToggleModule,
    MatDividerModule,
    MatProgressBarModule,
    MatRippleModule
  ],
  templateUrl: './social-comments.component.html',
  styleUrls: ['./social-comments.component.scss']
})
export class SocialCommentsComponent implements OnInit, OnDestroy {

  private readonly socialService = inject(SocialService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroy$ = new Subject<void>();



  // ================================================================
  // SIGNALS POUR LA RÉACTIVITÉ
  // ================================================================
  isLoading = signal(true);
  comments = signal<Comment[]>([]);
  searchQuery = signal('');
  selectedStatus = signal('');
  statusFilter = '';
  showOnlyFlagged = false;
  currentPage = signal(0);
  pageSize = signal(50);
  viewMode = 'table';
  sortOrder = 'newest';

  // Sélection multiple
  selectedComments = signal<Set<number>>(new Set());
  isAllSelected = computed(() => {
    const filtered = this.filteredComments();
    const selected = this.selectedComments();
    return filtered.length > 0 && filtered.every(c => selected.has(c.id));
  });
  isSomeSelected = computed(() => {
    const selected = this.selectedComments();
    return selected.size > 0;
  });



  // Top contributeurs depuis les données
  topContributors = signal<any[]>([]);

  // Ajouter après les autres signals
  globalStats = signal<any>({
    totalComments: 0,
    totalLikes: 0,
    uniqueContributors: 0
  });

  // ================================================================
  // COLONNES DU TABLEAU
  // ================================================================
  displayedColumns: string[] = [
    'select',
    'author',
    'content',
    'status',
    'engagement',
    'date',
    'actions'
  ];

  // ================================================================
  // COMPUTED PROPERTIES
  // ================================================================
  filteredComments = computed(() => {
    const comments = this.comments();
    const search = this.searchQuery().toLowerCase();
    const status = this.selectedStatus();

    return comments.filter(comment => {
      // Filtre par recherche
      if (search) {
        const matchesContent = comment.content.toLowerCase().includes(search);
        const matchesAuthor = comment.author?.name?.toLowerCase().includes(search);
        if (!matchesContent && !matchesAuthor) return false;
      }

      // Filtre par type
      if (status) {
        if (comment.target_type !== status) return false;
      }

      // Filtre par statut
      if (this.statusFilter) {
        switch (this.statusFilter) {
          case 'approved':
            if (!comment.is_approved) return false;
            break;
          case 'pending':
            if (comment.is_approved) return false;
            break;
          case 'flagged':
            if (!comment.is_flagged) return false;
            break;
        }
      }

      // Filtre signalés uniquement
      if (this.showOnlyFlagged) {
        if (!comment.is_flagged) return false;
      }

      return true;
    });
  });

  paginatedComments = computed(() => {
    const filtered = this.filteredComments();
    const start = this.currentPage() * this.pageSize();
    const end = start + this.pageSize();
    return filtered.slice(start, end);
  });

  // ✅ Total commentaires depuis le backend
  totalComments = computed(() => {
    return this.globalStats().totalComments || this.comments().length;
  });

  todayComments = computed(() => {
    const today = new Date().toDateString();
    return this.comments().filter(c =>
      new Date(c.created_at).toDateString() === today
    ).length;
  });

  uniqueAuthors = computed(() => {
    const comments = this.comments();
    const uniqueAuthors = new Set(comments.map(c => c.user_id));
    return uniqueAuthors.size;
  });

  averageLikes = computed(() => {
    const total = this.globalStats().totalComments || this.comments().length;
    const likes = this.globalStats().totalLikes ||
      this.comments().reduce((sum, c) => sum + (c.like_count || 0), 0);

    if (total === 0) return 0;
    return likes / total;
  });

  // ================================================================
  // LIFECYCLE HOOKS
  // ================================================================
  ngOnInit(): void {
    this.loadAllCommentsFromAPI();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ================================================================
  // CHARGEMENT DES DONNÉES
  // ================================================================
  private loadAllCommentsFromAPI(): void {
    console.log('📊 Chargement commentaires depuis API globale...');
    this.isLoading.set(true);

    // ✅ Charger les commentaires ET les stats globales
    Promise.all([
      this.socialService.getAllCommentsGlobal(1000, 0).toPromise(),
      this.socialService.getGlobalStats().toPromise()
    ]).then(([commentsResponse, statsResponse]) => {

      if (commentsResponse?.comments) {
        console.log(`${commentsResponse.comments.length} commentaires récupérés`);
        this.comments.set(commentsResponse.comments);
        this.calculateTopContributors();
      } else {
        this.comments.set([]);
        this.topContributors.set([]);
      }

      // ✅ Stocker les stats globales du backend
      if (statsResponse) {
        console.log('📊 Stats globales:', statsResponse);
        this.globalStats.set({
          totalComments: statsResponse.totalComments,
          totalLikes: statsResponse.totalLikes,
          uniqueContributors: statsResponse.uniqueContributors
        });
      }

      this.isLoading.set(false);
      this.showSuccessMessage(`${this.comments().length} commentaires chargés !`);

    }).catch(error => {
      console.error('❌ Erreur API:', error);
      this.isLoading.set(false);
      this.comments.set([]);
      this.snackBar.open(
        'Erreur de connexion API. Vérifiez que le backend est démarré.',
        'Fermer',
        { duration: 6000 }
      );
    });
  }

  refreshData(): void {
    this.loadAllCommentsFromAPI();
  }

  // ================================================================
  // MÉTHODES POUR TOP CONTRIBUTEURS ET STATS
  // ================================================================
  private calculateTopContributors(): void {
    const comments = this.comments();
    if (comments.length === 0) {
      this.topContributors.set([]);
      return;
    }

    // Grouper par auteur et calculer les stats
    const contributorsMap = new Map();
    comments.forEach(comment => {
      const authorId = comment.user_id;
      const authorName = comment.author?.name || `Utilisateur ${authorId}`;

      if (!contributorsMap.has(authorId)) {
        contributorsMap.set(authorId, {
          id: authorId,
          name: authorName,
          commentCount: 0,
          totalLikes: 0
        });
      }

      const contributor = contributorsMap.get(authorId);
      contributor.commentCount++;
      contributor.totalLikes += comment.like_count || 0;
    });

    // Convertir en array et trier par engagement total
    const contributors = Array.from(contributorsMap.values())
      .sort((a, b) => (b.commentCount * 2 + b.totalLikes) - (a.commentCount * 2 + a.totalLikes));

    this.topContributors.set(contributors);
  }

  getTopContributors(): any[] {
    return this.topContributors();
  }

  getPendingCount(): number {
    return this.comments().filter(c => !c.is_approved).length;
  }

  getPendingPercentage(): number {
    const total = this.totalComments();
    if (total === 0) return 0;
    return (this.getPendingCount() / total) * 100;
  }

// ✅ Likes totaux depuis le backend (table likes)
  getTotalLikes(): number {
    return this.globalStats().totalLikes ||
      this.comments().reduce((sum, c) => sum + (c.like_count || 0), 0);
  }

// ✅ Contributeurs uniques depuis le backend
  getUniqueAuthors(): number {
    return this.globalStats().uniqueContributors || this.uniqueAuthors();
  }



  getApprovedCount(): number {
    return this.comments().filter(c => c.is_approved !== false).length;
  }

  getFlaggedCount(): number {
    return this.comments().filter(c => c.is_flagged).length;
  }

  getCommentsCountByType(type: string): number {
    return this.comments().filter(c => c.target_type === type).length;
  }

  // ================================================================
  // MÉTHODES POUR LE TABLEAU STYLE SURVEYS
  // ================================================================
  getCommentStatus(comment: Comment): string {
    if (comment.is_flagged) return 'flagged';
    if (!comment.is_approved) return 'pending';
    return 'approved';
  }

  getCommentStatusLabel(comment: Comment): string {
    const status = this.getCommentStatus(comment);
    switch (status) {
      case 'flagged': return 'Signalé';
      case 'pending': return 'En attente';
      case 'approved': return 'Approuvé';
      default: return 'Inconnu';
    }
  }

  getActiveFiltersCount(): number {
    let count = 0;
    if (this.searchQuery()) count++;
    if (this.selectedStatus()) count++;
    if (this.statusFilter) count++;
    if (this.showOnlyFlagged) count++;
    return count;
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedStatus.set('');
    this.statusFilter = '';
    this.showOnlyFlagged = false;
    this.currentPage.set(0);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.currentPage.set(0);
  }

  applyQuickFilter(type: string): void {
    this.resetFilters();

    switch (type) {
      case 'pending':
        this.statusFilter = 'pending';
        break;
      case 'flagged':
        this.statusFilter = 'flagged';
        break;
      case 'popular':
        this.sortOrder = 'most_liked';
        break;
      case 'recent':
        this.sortOrder = 'newest';
        break;
    }

    this.onFilterChange();
  }

  getContributorEngagement(contributor: any): number {
    if (contributor.commentCount === 0) return 0;
    return Math.round((contributor.totalLikes / contributor.commentCount) * 10);
  }

  rewardContributor(contributor: any): void {
    this.showInfoMessage('Système de récompenses en cours de développement');
  }

  // ================================================================
  // FILTRES ET RECHERCHE
  // ================================================================
  updateSearchQuery(value: string): void {
    this.searchQuery.set(value);
    this.onSearchChange();
  }

  updateSelectedStatus(value: string): void {
    this.selectedStatus.set(value);
    this.onFilterChange();
  }

  onSearchChange(): void {
    this.currentPage.set(0);
  }

  onFilterChange(): void {
    this.currentPage.set(0);
  }

  onPageChange(event: any): void {
    this.currentPage.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
  }

  // ================================================================
  // ACTIONS SUR LES COMMENTAIRES
  // ================================================================
  selectComment(comment: Comment): void {
    console.log('Sélection commentaire:', comment.id);
  }

  toggleCommentLike(comment: Comment): void {
    this.socialService.toggleLike({
      targetType: TargetType.COMMENT,
      targetId: comment.id
    }).subscribe({
      next: (response) => {
        this.comments.update(comments =>
          comments.map(c =>
            c.id === comment.id
              ? {
                ...c,
                isLikedByUser: response.liked,
                like_count: response.likeCount || c.like_count
              }
              : c
          )
        );
        this.showSuccessMessage(response.liked ? 'Commentaire liké' : 'Like retiré');
      },
      error: (error) => {
        console.error('Erreur toggle like:', error);
        this.showErrorMessage('Erreur lors du like');
      }
    });
  }

  approveComment(comment: Comment): void {
    this.socialService.approveComment(comment.id).subscribe({
      next: () => {
        this.comments.update(comments =>
          comments.map(c =>
            c.id === comment.id ? { ...c, is_approved: true } : c
          )
        );
        this.showSuccessMessage('Commentaire approuvé');
      },
      error: (error) => {
        console.error('Erreur approbation:', error);
        this.showErrorMessage('Erreur lors de l\'approbation');
      }
    });
  }

  flagComment(comment: Comment): void {
    this.socialService.flagComment(comment.id).subscribe({
      next: () => {
        this.comments.update(comments =>
          comments.map(c =>
            c.id === comment.id ? { ...c, is_flagged: true } : c
          )
        );
        this.showSuccessMessage('Commentaire signalé');
      },
      error: (error) => {
        console.error('Erreur signalement:', error);
        this.showErrorMessage('Erreur lors du signalement');
      }
    });
  }

  unflagComment(comment: Comment): void {
    this.socialService.unflagComment(comment.id).subscribe({
      next: () => {
        this.comments.update(comments =>
          comments.map(c =>
            c.id === comment.id ? { ...c, is_flagged: false } : c
          )
        );
        this.showSuccessMessage('Signalement retiré');
      },
      error: (error) => {
        console.error('Erreur retrait signalement:', error);
        this.showErrorMessage('Erreur lors du retrait');
      }
    });
  }

  /**
   * Supprimer un commentaire (corrigé pour admin)
   */
  deleteComment(comment: Comment): void {
    if (confirm(`Supprimer définitivement le commentaire de ${comment.author?.name || 'cet utilisateur'} ?`)) {
      this.socialService.deleteCommentAdmin(comment.id).subscribe({
        next: () => {
          this.comments.update(comments =>
            comments.filter(c => c.id !== comment.id)
          );
          this.selectedComments.update(selected => {
            const newSet = new Set(selected);
            newSet.delete(comment.id);
            return newSet;
          });
          this.showSuccessMessage('Commentaire supprimé');
        },
        error: (error) => {
          console.error('Erreur suppression:', error);
          this.showErrorMessage('Erreur lors de la suppression');
        }
      });
    }
  }


  /**
   * Supprimer les commentaires sélectionnés en masse
   */
  deleteSelectedComments(): void {
    const selectedIds = Array.from(this.selectedComments());

    if (selectedIds.length === 0) {
      this.showInfoMessage('Aucun commentaire sélectionné');
      return;
    }

    if (confirm(`Supprimer définitivement ${selectedIds.length} commentaire(s) ?`)) {
      this.isLoading.set(true);

      this.socialService.deleteCommentsBulk(selectedIds).subscribe({
        next: (result) => {
          // Retirer les commentaires supprimés de la liste
          this.comments.update(comments =>
            comments.filter(c => !selectedIds.includes(c.id))
          );

          // Vider la sélection
          this.selectedComments.set(new Set());

          this.isLoading.set(false);

          if (result.failed > 0) {
            this.showInfoMessage(`${result.deleted} supprimé(s), ${result.failed} échec(s)`);
          } else {
            this.showSuccessMessage(`${result.deleted} commentaire(s) supprimé(s)`);
          }
        },
        error: (error) => {
          console.error('Erreur suppression en masse:', error);
          this.isLoading.set(false);
          this.showErrorMessage('Erreur lors de la suppression en masse');
        }
      });
    }
  }

  /**
   * Annuler la sélection
   */
  clearSelection(): void {
    this.selectedComments.set(new Set());
  }


  // ================================================================
  // NAVIGATION
  // ================================================================
  viewCommentTarget(comment: Comment): void {
    const routes: Record<string, string[]> = {
      'survey': ['/admin/surveys/detail', comment.target_id.toString()],
      'survey_analysis': ['/admin/analytics/analysis', comment.target_id.toString()],
      'user_survey': ['/admin/surveys/responses', comment.target_id.toString()]
    };

    const route = routes[comment.target_type];
    if (route) {
      this.router.navigate(route);
    } else {
      this.showInfoMessage(`Navigation ${comment.target_type} non disponible`);
    }
  }

  viewAuthorProfile(author: Author): void {
    if (author?.id) {
      this.router.navigate(['/users/detail', author.id]);
    } else {
      this.showInfoMessage('Profil utilisateur non disponible');
    }
  }

  // ================================================================
  // EXPORT
  // ================================================================
  exportComments(format: 'csv' | 'json'): void {
    const comments = this.filteredComments();

    if (comments.length === 0) {
      this.showInfoMessage('Aucun commentaire à exporter');
      return;
    }

    try {
      if (format === 'csv') {
        const headers = ['ID', 'Auteur', 'Contenu', 'Type', 'Target_ID', 'Likes', 'Date', 'Statut'];
        const csvRows = comments.map(c => [
          c.id,
          `"${c.author?.name || `Utilisateur ${c.user_id}`}"`,
          `"${c.content.replace(/"/g, '""')}"`,
          c.target_type,
          c.target_id,
          c.like_count || 0,
          c.created_at,
          c.is_approved ? 'Approuvé' : 'En attente'
        ]);

        const csvContent = [headers, ...csvRows]
          .map(row => row.join(','))
          .join('\n');

        this.downloadFile(csvContent, `commentaires_${Date.now()}.csv`, 'text/csv');
      } else {
        const jsonContent = JSON.stringify({
          export_date: new Date().toISOString(),
          total_comments: comments.length,
          comments: comments.map(c => ({
            id: c.id,
            author: c.author?.name || `Utilisateur ${c.user_id}`,
            content: c.content,
            target_type: c.target_type,
            target_id: c.target_id,
            likes: c.like_count || 0,
            replies: c.reply_count || 0,
            approved: c.is_approved,
            flagged: c.is_flagged,
            created_at: c.created_at,
            updated_at: c.updated_at
          }))
        }, null, 2);

        this.downloadFile(jsonContent, `commentaires_${Date.now()}.json`, 'application/json');
      }

      this.showSuccessMessage(`Export ${format.toUpperCase()} généré avec succès`);
    } catch (error) {
      console.error('Erreur export:', error);
      this.showErrorMessage('Erreur lors de l\'export');
    }
  }

  private downloadFile(content: string, filename: string, contentType: string): void {
    const blob = new Blob([content], { type: contentType });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  // ================================================================
  // UTILITAIRES D'INTERFACE
  // ================================================================
  trackByCommentId(index: number, comment: Comment): number {
    return comment.id;
  }

  getAuthorInitials(name: string): string {
    if (!name) return 'U';
    return name.split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  getAvatarColor(userId: number): string {
    const colors = [
      '#f97316', '#ef4444', '#3b82f6', '#10b981', '#8b5cf6',
      '#f59e0b', '#ec4899', '#06b6d4', '#84cc16', '#f43f5e'
    ];
    return colors[userId % colors.length];
  }

  getTargetIcon(targetType: string): string {
    const icons: Record<string, string> = {
      'survey': 'poll',
      'survey_analysis': 'analytics',
      'user_survey': 'assignment',
      'comment': 'forum'
    };
    return icons[targetType] || 'help_outline';
  }

  getTargetLabel(targetType: string): string {
    const labels: Record<string, string> = {
      'survey': 'Sondage',
      'survey_analysis': 'Analyse',
      'user_survey': 'Participation',
      'comment': 'Réponse'
    };
    return labels[targetType] || targetType;
  }

  calculateEngagementScore(comment: Comment): number {
    const likes = comment.like_count || 0;
    const replies = comment.reply_count || 0;
    const views = Math.max(likes * 3, 1); // Estimation des vues

    return Math.round(((likes + replies * 2) / views) * 100);
  }

  getEmptyStateMessage(): string {
    if (this.searchQuery()) {
      return `Aucun commentaire trouvé pour "${this.searchQuery()}"`;
    }
    if (this.selectedStatus()) {
      return `Aucun commentaire de type "${this.getTargetLabel(this.selectedStatus())}"`;
    }
    if (this.showOnlyFlagged) {
      return 'Aucun commentaire signalé';
    }
    if (this.statusFilter) {
      return `Aucun commentaire avec le statut "${this.statusFilter}"`;
    }
    return 'Aucun commentaire dans votre base de données';
  }

  // ================================================================
  // MÉTHODES POUR LE MENU ANALYTICS
  // ================================================================
  openTopContributors(): void {
    // Naviguer vers une page dédiée aux contributeurs
    this.router.navigate(['/admin/social/contributors']);
  }

  openEngagementAnalytics(): void {
    // Naviguer vers les analytics d'engagement
    this.router.navigate(['/admin/social/analytics/engagement']);
  }

  openContentAnalytics(): void {
    // Naviguer vers l'analyse de contenu
    this.router.navigate(['/admin/social/analytics/content']);
  }

  generateReport(): void {
    this.showInfoMessage('Génération de rapport en cours de développement');
  }
  private showSuccessMessage(message: string): void {
    this.snackBar.open(message, '✓', {
      duration: 3000,
      panelClass: ['success-snackbar']
    });
  }

  private showErrorMessage(message: string): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 5000,
      panelClass: ['error-snackbar']
    });
  }

  private showInfoMessage(message: string): void {
    this.snackBar.open(message, 'OK', {
      duration: 4000,
      panelClass: ['info-snackbar']
    });
  }




  /**
   * Toggle sélection d'un commentaire
   */
  toggleSelection(comment: Comment): void {
    this.selectedComments.update(selected => {
      const newSet = new Set(selected);
      if (newSet.has(comment.id)) {
        newSet.delete(comment.id);
      } else {
        newSet.add(comment.id);
      }
      return newSet;
    });
  }

  /**
   * Toggle sélection de tous les commentaires
   */
  toggleSelectAll(): void {
    const filtered = this.filteredComments();
    const selected = this.selectedComments();

    if (this.isAllSelected()) {
      // Désélectionner tous
      this.selectedComments.set(new Set());
    } else {
      // Sélectionner tous les filtrés
      this.selectedComments.set(new Set(filtered.map(c => c.id)));
    }
  }

  /**
   * Vérifier si un commentaire est sélectionné
   */
  isSelected(comment: Comment): boolean {
    return this.selectedComments().has(comment.id);
  }





}
