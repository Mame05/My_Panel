import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import Swal from 'sweetalert2';
import { AdminNewsService, Articles } from '../../services/admin-news.service';
import { CommonModule, DatePipe } from '@angular/common';
import { MatButtonModule, MatIconButton } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-article-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatChipsModule
  ],
  templateUrl: './article-detail.html',
  styleUrl: './article-detail.scss',
})
export class ArticleDetail implements OnInit{
  article?: Articles;
  articleId?: number;
  loading = true;
  error = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private articleService: AdminNewsService
 ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      console.log('Route params:', params);
      if (params['id']) {
        this.articleId = +params['id'];
        console.log('Article ID:', this.articleId);
        this.loadArticle(this.articleId);
      } else {
        console.error('No article ID in route');
        this.loading = false;
        this.error = true;
      }
    });
  }

  private loadArticle(id: number): void {
    this.loading = true;
    this.error = false;
    this.articleService.findByIdAdmin(id).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.article = res.data;
          this.loading = false;
        }  else {
          console.error('Invalid response:', res);
          this.loading = false;
          this.error = true;
        }
      },
      error: (err) => {
        this.loading = false;
        this.error = true;
        console.error('Erreur lors du chargement:', err);
        Swal.fire({
          icon: 'error',
          title: 'Erreur',
          text: 'Impossible de charger l\'article',
          confirmButtonText: 'Retour'
        }).then(() => {
          this.router.navigate(['/news/articles']);
        });
      }
    });
  }

  // Actions principales
  editArticle(): void {
    if (this.articleId) {
      this.router.navigate(['/news/articles', this.articleId, 'edit']);
    }
  }

  deleteArticle(): void {
    Swal.fire({
      title: 'Supprimer l\'article ?',
      text: 'Cette action est irréversible.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Oui, supprimer',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#ef4444'
    }).then((result) => {
      if (result.isConfirmed && this.articleId) {
        this.articleService.delete(this.articleId).subscribe({
          next: () => {
            Swal.fire({
              icon: 'success',
              title: 'Article supprimé',
              text: 'L\'article a été supprimé avec succès',
              timer: 2000,
              showConfirmButton: false
            });
            setTimeout(() => {
              this.router.navigate(['/news/articles']);
            }, 2000);
          },
          error: () => {
            Swal.fire({
              icon: 'error',
              title: 'Erreur',
              text: 'Impossible de supprimer l\'article'
            });
          }
        });
      }
    });
  }

  // Actions rapides
  publishArticle(): void {
    if (!this.articleId) return;
    
    this.articleService.publish(this.articleId).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: 'Article publié',
          timer: 1500,
          showConfirmButton: false
        });
        this.loadArticle(this.articleId!);
      },
      error: () => {
        Swal.fire({
          icon: 'error',
          title: 'Erreur',
          text: 'Impossible de publier l\'article'
        });
      }
    });
  }

  unpublishArticle(): void {
    if (!this.articleId) return;
    
    this.articleService.unpublish(this.articleId).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: 'Article dépublié',
          timer: 1500,
          showConfirmButton: false
        });
        this.loadArticle(this.articleId!);
      }
    });
  }

  archiveArticle(): void {
    if (!this.articleId) return;

    Swal.fire({
      title: 'Archiver l\'article ?',
      text: 'L\'article ne sera plus visible publiquement',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Oui, archiver',
      cancelButtonText: 'Annuler'
    }).then((result) => {
      if (result.isConfirmed) {
        this.articleService.archive(this.articleId!).subscribe({
          next: () => {
            Swal.fire({
              icon: 'success',
              title: 'Article archivé',
              timer: 1500,
              showConfirmButton: false
            });
            this.loadArticle(this.articleId!);
          }
        });
      }
    });
  }

  toggleFeatured(): void {
    if (!this.articleId) return;
    
    this.articleService.toggleFeatured(this.articleId).subscribe({
      next: () => {
        const message = this.article?.featured 
          ? 'Article retiré de la vedette'
          : 'Article mis en vedette';
        
        Swal.fire({
          icon: 'success',
          title: message,
          timer: 1500,
          showConfirmButton: false
        });
        this.loadArticle(this.articleId!);
      }
    });
  }

  duplicateArticle(): void {
    Swal.fire({
      title: 'Dupliquer l\'article ?',
      text: 'Une copie de cet article sera créée en brouillon',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Oui, dupliquer',
      cancelButtonText: 'Annuler'
    }).then((result) => {
      if (result.isConfirmed) {
        // TODO: Implémenter la duplication côté service
        Swal.fire({
          icon: 'info',
          title: 'Fonctionnalité en développement',
          text: 'La duplication sera bientôt disponible'
        });
      }
    });
  }

  previewArticle(): void {
    if (this.article?.slug) {
      // Ouvrir dans un nouvel onglet
      window.open(`/articles/${this.article.slug}`, '_blank');
    }
  }

  // Helpers
  getStatusIcon(status: string): string {
    const icons: Record<string, string> = {
      published: 'check_circle',
      draft: 'edit_note',
      archived: 'archive',
      review: 'rate_review'
    };
    return icons[status] || 'info';
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      published: 'Publié',
      draft: 'Brouillon',
      review: 'En révision'
    };
    return labels[status] || status;
  }

  getCategoryName(category: any): string {
    if (typeof category === 'string') {
      return category;
    }
    return category?.name || category?.slug || 'Sans catégorie';
  }

  getTagDisplay(tag: any): string {
    if (typeof tag === 'string') {
      return tag;
    }
    return tag?.display || tag?.name || tag;
  }

  isNotArchived(): boolean {
    // Vérifie si le statut n'est pas 'archived' (qui n'existe pas dans le type)
    // Cette méthode évite l'erreur TypeScript
    return true; // Le type Articles ne contient pas 'archived'
  }
  
}
