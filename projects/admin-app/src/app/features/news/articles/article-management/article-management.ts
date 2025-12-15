import { Component, OnInit } from '@angular/core';
import { AdminNewsService } from '../../services/admin-news.service';
import { CommonModule } from '@angular/common';
import { MatCheckboxChange, MatCheckboxModule } from '@angular/material/checkbox';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import Swal from 'sweetalert2';

// Interface locale pour l'affichage (étend le modèle Article)
interface ArticleDisplay {
  id: number;
  title: string;
  status: 'draft' | 'published' | 'archived';
  featured: boolean;

  // Flexible (API ou mock)
  author: { name: string } | string;

  createdAt: string | Date;

  // Ajout pour le mock
  views?: number;
  likes?: number;
}

interface Filters {
  search: string;
  status: string;
  sortBy: string;
  sortOrder: string;
}

@Component({
  selector: 'app-article-management',
  standalone: true,
  imports: [CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    // Material Modules
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatTableModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatTooltipModule,
    MatPaginatorModule
  ],
  templateUrl: './article-management.html',
  styleUrl: './article-management.scss',
})

export class ArticleManagement implements OnInit {

// Table columns
  displayedColumns: string[] = [
    'select',
    'title',
    'author',
    'status',
    'featured',
    'date',
    'actions'
  ];

  // Data
  articles: ArticleDisplay[] = [];
  selectedIds: number[] = [];

  // Filters
  filters: Filters = {
    search: '',
    status: '',
    sortBy: 'createdAt',
    sortOrder: 'desc'
  };

  // Pagination
  page: number = 1;
  limit: number = 10;
  total: number = 0;
  totalPages: number = 0;

  // Stats
  publishedCount: number = 0;
  draftCount: number = 0;
  archivedCount: number = 0;

  // Helper for template
  Math = Math;


  constructor(private newsService: AdminNewsService, private router: Router) {}

  ngOnInit() {
    this.loadArticles();
    this.loadStats();

  }
 
  //
  loadArticles() {
    let params: any = {
    sortBy: this.filters.sortBy,
    sortOrder: this.filters.sortOrder,
    page: this.page,
    limit: this.limit,
   };

    if (this.filters.search.trim() !== '') {
    params.search = this.filters.search.trim();
   }

    if (this.filters.status !== '') {
    params.status = this.filters.status;
   }

    this.newsService.findAllAdmin(params).subscribe({ next: (response) => {
      console.log("RESPONSE :", response);
      this.articles = response.data.map((a: any) => ({
        id: a.id,
        title: a.title,
        status: a.status.toLowerCase().trim(), //as 'draft' | 'published' | 'archived',
        featured: a.featured,
        author: typeof a.author === 'string' ? { name: a.author } : a.author,
        createdAt: a.createdAt,
        views: a.views,
        likes: a.likes,
      }));
      this.total = response.meta?.total || 0; 
      this.totalPages = Math.ceil(this.total / this.limit);
       // 🔥 recalculer ici !
      this.recalculateStats();
      },
      error: (err) => {
        console.error("API ERROR :", err);
      }
    });
  }
  recalculateStats() {
  this.publishedCount = this.articles.filter(a => a.status === 'published').length;
  this.draftCount = this.articles.filter(a => a.status === 'draft').length;
  this.archivedCount = this.articles.filter(a => a.status === 'archived').length;
}


  loadStats(): void {
    this.newsService.getStats().subscribe(stats => {
    console.log('STATS RESPONSE:', stats);
    this.publishedCount = this.articles.filter(a => a.status === 'published').length;
    this.draftCount = this.articles.filter(a => a.status === 'draft').length;
    this.archivedCount = this.articles.filter(a => a.status === 'archived').length;
    });

  }

  // ===== FILTERS =====
  applyFilters(): void {
    this.page = 1;
    this.loadArticles();
  }

  resetFilters(): void {
    this.filters = {
      search: '',
      status: '',
      sortBy: 'createdAt',
      sortOrder: 'desc'
    };
    this.applyFilters();
  }

  // ===== SELECTION =====
  toggleSelectAll(event: MatCheckboxChange): void {
    if (event.checked) {
      this.selectedIds = this.articles.map(a => a.id);
    } else {
      this.selectedIds = [];
    }
  }

  toggleSelect(id: number): void {
    const index = this.selectedIds.indexOf(id);
    if (index > -1) {
      this.selectedIds.splice(index, 1);
    } else {
      this.selectedIds.push(id);
    }
  }

  isSelected(id: number): boolean {
    return this.selectedIds.includes(id);
  }

  isAllSelected(): boolean {
    return this.articles.length > 0 && 
           this.selectedIds.length === this.articles.length;
  }

  isSomeSelected(): boolean {
    return this.selectedIds.length > 0 && 
           this.selectedIds.length < this.articles.length;
  }

  // ===== SINGLE ACTIONS =====
  onPublish(id: number): void {
    console.log('Publier:', id);
    this.newsService.publish(id).subscribe(() => {
      this.reloadArticle(id, 'published');
      this.loadStats();
    });
  }

  onUnpublish(id: number): void {
  console.log('Dépublier:', id);
  this.newsService.unpublish(id).subscribe(() => {
    this.reloadArticle(id, 'draft');
    this.loadStats();
   });
 }


  onArchive(id: number): void {
    console.log('Archiver:', id);
    this.newsService.archive(id).subscribe(() => {
      this.reloadArticle(id, 'archived');
      this.loadStats();
    });
  }

  onDelete(id: number): void {
    Swal.fire({
    title: 'Êtes-vous sûr ?',
    text: "Cette action est irréversible !",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#3085d6',
    confirmButtonText: 'Oui, supprimer !',
    cancelButtonText: 'Annuler'
  }).then((result) => {
    if (result.isConfirmed) {
    this.newsService.delete(id).subscribe(() => {
      this.articles = this.articles.filter(a => a.id !== id);
      this.loadStats();
      Swal.fire(
          'Supprimé !',
          "L'article a été supprimé.",
          'success'
        );
      }, (err) => {
        Swal.fire(
          'Erreur !',
          "Impossible de supprimer l'article.",
          'error'
        );
      });
    }
    });
  }

  onToggleFeatured(id: number): void {
    console.log('Toggle featured:', id);
    this.newsService.toggleFeatured(id).subscribe(() => {
      const article = this.articles.find(a => a.id === id);
      if (article) article.featured = !article.featured;
      this.loadStats();
    });
  }

  // ===== BULK ACTIONS =====
  onBulkPublish(): void {
  console.log('Publier:', this.selectedIds);
  this.newsService.bulkPublish(this.selectedIds).subscribe(() => {
    this.loadArticles();
    this.selectedIds = [];
  });
}

onBulkArchive(): void {
  console.log('Archiver:', this.selectedIds);
  this.newsService.bulkArchive(this.selectedIds).subscribe(() => {
    this.articles.forEach(a => {
      if (this.selectedIds.includes(a.id)) {
        a.status = 'archived';
      }
    });
    this.selectedIds = [];
  });
}

onBulkDelete(): void {
  if (!confirm(`Êtes-vous sûr de vouloir supprimer ${this.selectedIds.length} article(s) ?`)) return;
  console.log('Supprimer:', this.selectedIds);
  this.newsService.bulkDelete(this.selectedIds).subscribe(() => {
    this.articles = this.articles.filter(
      a => !this.selectedIds.includes(a.id)
    );
    this.selectedIds = [];
  });
}


  reloadArticle(id: number, status:  'published' | 'draft' | 'archived') {
    const article = this.articles.find(a => a.id === id);
    if (article) article.status = status;
  }

  onFiltersChange(filters: any) {
    this.filters = filters;
    this.page = 1;
    this.loadArticles();
  }

  // ===== PAGINATION =====
  onPageChange(event: PageEvent) {
    this.page = event.pageIndex + 1;
    this.limit = event.pageSize;
    this.loadArticles();
  }

  // ===== HELPERS =====
  getStatusIcon(status: string): string {
    const icons: Record<string, string> = {
      published: 'check_circle',
      draft: 'edit_note',
      archived: 'archive'
    };
    return icons[status] || 'info';
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      published: 'Publié',
      draft: 'Brouillon',
      archived: 'Archivé'
    };
    return labels[status] || status;
  }

  // Méthode de la modification
  editArticle(id: number) {
  this.router.navigate(['/news/articles', id, 'edit']);
  // ou bien comme ça:this.router.navigate([`/news/articles/${id}/edit`]);
 }
 
}
