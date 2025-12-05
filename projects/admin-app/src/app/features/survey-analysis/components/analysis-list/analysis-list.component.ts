// ================================================================
// COMPONENT - ANALYSIS LIST (CORRIGÉ - Sans code du generator)
// projects/admin-app/src/app/features/survey-analysis/components/analysis-list/analysis-list.component.ts
// ================================================================

import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import Swal from 'sweetalert2';

import { SurveyAnalysisService } from '../../services/survey-analysis.service';
import {
  SurveyAnalysis,
  AnalysisFilters,
  AnalysisSortBy
} from '../../models/survey-analysis.model';
import {MatCard} from '@angular/material/card';

import {MatRippleModule} from '@angular/material/core';

@Component({
  selector: 'app-analysis-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatChipsModule,
    MatCheckboxModule,
    MatMenuModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatDividerModule,
    MatCard,
    MatRippleModule
  ],
  templateUrl: './analysis-list.component.html',
  styleUrls: ['./analysis-list.component.scss']
})
export class AnalysisListComponent implements OnInit {
  private analysisService = inject(SurveyAnalysisService);
  private router = inject(Router);

  // Signals
  analyses = signal<SurveyAnalysis[]>([]);
  loading = signal(false);
  selectedIds = signal<number[]>([]);

  // Filters
  filters: AnalysisFilters = {
    page: 1,
    limit: 20,
    sortBy: AnalysisSortBy.RECENT
  };

  // Pagination
  totalPages = 0;
  totalItems = 0;

  // Enums pour le template
  readonly AnalysisSortBy = AnalysisSortBy;

  ngOnInit(): void {
    this.loadAnalyses();
  }

  // ===== COMPUTED PROPERTIES =====

  get publishedCount(): number {
    return this.analyses().filter(a => a.isPublished).length;
  }

  get draftCount(): number {
    return this.analyses().filter(a => !a.isPublished).length;
  }

  // ===== CHARGEMENT =====

  async loadAnalyses(): Promise<void> {
    this.loading.set(true);
    try {
      const response = await this.analysisService.getAll(this.filters).toPromise();
      if (response) {
        this.analyses.set(response.data);
        this.totalPages = response.meta.totalPages;
        this.totalItems = response.meta.total;
      }
    } catch (error) {
      console.error('Erreur chargement analyses:', error);
      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: 'Impossible de charger les analyses'
      });
    } finally {
      this.loading.set(false);
    }
  }

  // ===== FILTRES =====

  onSearchChange(search: string): void {
    this.filters.search = search;
    this.filters.page = 1;
    this.loadAnalyses();
  }

  onFilterChange(): void {
    this.filters.page = 1;
    this.loadAnalyses();
  }

  onSortChange(): void {
    this.loadAnalyses();
  }

  clearFilters(): void {
    this.filters = {
      page: 1,
      limit: 20,
      sortBy: AnalysisSortBy.RECENT
    };
    this.loadAnalyses();
  }

  // ===== PAGINATION =====

  goToPage(page: number): void {
    this.filters.page = page;
    this.loadAnalyses();
  }

  nextPage(): void {
    if (this.filters.page! < this.totalPages) {
      this.filters.page!++;
      this.loadAnalyses();
    }
  }

  previousPage(): void {
    if (this.filters.page! > 1) {
      this.filters.page!--;
      this.loadAnalyses();
    }
  }

  // ===== SÉLECTION =====

  toggleSelection(id: number): void {
    const selected = this.selectedIds();
    const index = selected.indexOf(id);

    if (index > -1) {
      selected.splice(index, 1);
    } else {
      selected.push(id);
    }

    this.selectedIds.set([...selected]);
  }

  selectAll(): void {
    if (this.selectedIds().length === this.analyses().length) {
      this.selectedIds.set([]);
    } else {
      this.selectedIds.set(this.analyses().map(a => a.id));
    }
  }

  isSelected(id: number): boolean {
    return this.selectedIds().includes(id);
  }

  // ===== ACTIONS =====

  navigateToGenerator(): void {
    this.router.navigate(['/survey-analysis/generate']);
  }

  viewAnalysis(id: number): void {
    this.router.navigate(['/survey-analysis', id]);
  }

  editAnalysis(id: number): void {
    this.router.navigate(['/survey-analysis', id, 'edit']);
  }

  async togglePublish(analysis: SurveyAnalysis): Promise<void> {
    try {
      if (analysis.isPublished) {
        await this.analysisService.unpublish(analysis.id).toPromise();
        Swal.fire({
          icon: 'success',
          title: 'Dépubliée',
          text: 'L\'analyse a été dépubliée',
          timer: 2000,
          showConfirmButton: false
        });
      } else {
        await this.analysisService.publish(analysis.id).toPromise();
        Swal.fire({
          icon: 'success',
          title: 'Publiée',
          text: 'L\'analyse est maintenant visible aux panélistes',
          timer: 2000,
          showConfirmButton: false
        });
      }
      this.loadAnalyses();
    } catch (error) {
      console.error('Erreur publication:', error);
      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: 'Impossible de modifier le statut'
      });
    }
  }

  async deleteAnalysis(id: number): Promise<void> {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Supprimer cette analyse ?',
      text: 'Cette action est irréversible',
      showCancelButton: true,
      confirmButtonText: 'Supprimer',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#ef4444'
    });

    if (result.isConfirmed) {
      try {
        await this.analysisService.delete(id).toPromise();
        Swal.fire({
          icon: 'success',
          title: 'Supprimée',
          text: 'L\'analyse a été supprimée',
          timer: 2000,
          showConfirmButton: false
        });
        this.loadAnalyses();
      } catch (error) {
        console.error('Erreur suppression:', error);
        Swal.fire({
          icon: 'error',
          title: 'Erreur',
          text: 'Impossible de supprimer l\'analyse'
        });
      }
    }
  }

  // ===== ACTIONS EN MASSE =====

  async bulkPublish(): Promise<void> {
    if (this.selectedIds().length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Aucune sélection',
        text: 'Veuillez sélectionner au moins une analyse'
      });
      return;
    }

    try {
      const response = await this.analysisService.bulkPublish(this.selectedIds()).toPromise();
      if (response) {
        Swal.fire({
          icon: 'success',
          title: 'Publiées',
          text: `${response.published} analyse(s) publiée(s)`,
          timer: 2000,
          showConfirmButton: false
        });
        this.selectedIds.set([]);
        this.loadAnalyses();
      }
    } catch (error) {
      console.error('Erreur publication en masse:', error);
      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: 'Impossible de publier les analyses'
      });
    }
  }

  async bulkDelete(): Promise<void> {
    if (this.selectedIds().length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Aucune sélection',
        text: 'Veuillez sélectionner au moins une analyse'
      });
      return;
    }

    const result = await Swal.fire({
      icon: 'warning',
      title: `Supprimer ${this.selectedIds().length} analyse(s) ?`,
      text: 'Cette action est irréversible',
      showCancelButton: true,
      confirmButtonText: 'Supprimer tout',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#ef4444'
    });

    if (result.isConfirmed) {
      try {
        const response = await this.analysisService.bulkDelete(this.selectedIds()).toPromise();
        if (response) {
          Swal.fire({
            icon: 'success',
            title: 'Supprimées',
            text: `${response.deleted} analyse(s) supprimée(s)`,
            timer: 2000,
            showConfirmButton: false
          });
          this.selectedIds.set([]);
          this.loadAnalyses();
        }
      } catch (error) {
        console.error('Erreur suppression en masse:', error);
        Swal.fire({
          icon: 'error',
          title: 'Erreur',
          text: 'Impossible de supprimer les analyses'
        });
      }
    }
  }

  // ===== HELPERS =====

  formatDate(date: string | Date): string {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  getStatusColor(isPublished: boolean): string {
    return isPublished ? 'success' : 'warning';
  }

  getStatusLabel(isPublished: boolean): string {
    return isPublished ? 'Publié' : 'Brouillon';
  }
}
