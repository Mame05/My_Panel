// ================================================================
// COMPONENT - ANALYSIS DETAIL
// projects/admin-app/src/app/features/survey-analysis/components/analysis-detail/analysis-detail.component.ts
// ================================================================

import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MarkdownModule } from 'ngx-markdown';
import Swal from 'sweetalert2';

import { SurveyAnalysisService } from '../../services/survey-analysis.service';
import { SurveyAnalysis } from '../../models/survey-analysis.model';

@Component({
  selector: 'app-analysis-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MarkdownModule
  ],
  templateUrl: './analysis-detail.component.html',
  styleUrls: ['./analysis-detail.component.scss']
})
export class AnalysisDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private analysisService = inject(SurveyAnalysisService);

  // Signals
  analysis = signal<SurveyAnalysis | null>(null);
  loading = signal(true);
  processing = signal(false);

  // Expose Math for template
  Math = Math;

  ngOnInit(): void {
    const id = this.route.snapshot.params['id'];
    if (id) {
      this.loadAnalysis(+id);
    }
  }

  // ===== CHARGEMENT =====

  private async loadAnalysis(id: number): Promise<void> {
    this.loading.set(true);

    try {
      const analysis = await this.analysisService.getOne(id).toPromise();
      if (analysis) {
        this.analysis.set(analysis);
      }
    } catch (error) {
      console.error('Erreur chargement analyse:', error);
      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: 'Impossible de charger l\'analyse'
      });
      this.router.navigate(['/survey-analysis']);
    } finally {
      this.loading.set(false);
    }
  }

  // ===== ACTIONS =====

  async publish(): Promise<void> {
    const analysis = this.analysis();
    if (!analysis) return;

    const result = await Swal.fire({
      title: 'Publier cette analyse ?',
      html: `
        <p>L'analyse sera visible par tous les panélistes dans leur feed.</p>
        <p class="text-secondary">Vous pourrez la dépublier à tout moment.</p>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Publier',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#f97316'
    });

    if (!result.isConfirmed) return;

    this.processing.set(true);

    try {
      const updated = await this.analysisService.publish(analysis.id).toPromise();
      if (updated) {
        this.analysis.set(updated);
        Swal.fire({
          icon: 'success',
          title: 'Analyse publiée !',
          text: 'L\'analyse est maintenant visible par les panélistes',
          timer: 2000,
          showConfirmButton: false
        });
      }
    } catch (error) {
      console.error('Erreur publication:', error);
      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: 'Impossible de publier l\'analyse'
      });
    } finally {
      this.processing.set(false);
    }
  }

  async unpublish(): Promise<void> {
    const analysis = this.analysis();
    if (!analysis) return;

    const result = await Swal.fire({
      title: 'Dépublier cette analyse ?',
      html: `
        <p>L'analyse ne sera plus visible par les panélistes.</p>
        <p class="text-secondary">Elle redeviendra un brouillon.</p>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Dépublier',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#f59e0b'
    });

    if (!result.isConfirmed) return;

    this.processing.set(true);

    try {
      const updated = await this.analysisService.unpublish(analysis.id).toPromise();
      if (updated) {
        this.analysis.set(updated);
        Swal.fire({
          icon: 'success',
          title: 'Analyse dépubliée',
          text: 'L\'analyse est maintenant un brouillon',
          timer: 2000,
          showConfirmButton: false
        });
      }
    } catch (error) {
      console.error('Erreur dépublication:', error);
      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: 'Impossible de dépublier l\'analyse'
      });
    } finally {
      this.processing.set(false);
    }
  }

  async delete(): Promise<void> {
    const analysis = this.analysis();
    if (!analysis) return;

    const result = await Swal.fire({
      title: 'Supprimer cette analyse ?',
      html: `
        <p><strong>Cette action est irréversible !</strong></p>
        <p>L'analyse et toutes ses interactions seront perdues.</p>
      `,
      icon: 'error',
      showCancelButton: true,
      confirmButtonText: 'Supprimer définitivement',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#ef4444'
    });

    if (!result.isConfirmed) return;

    this.processing.set(true);

    try {
      await this.analysisService.delete(analysis.id).toPromise();

      Swal.fire({
        icon: 'success',
        title: 'Analyse supprimée',
        text: 'L\'analyse a été supprimée définitivement',
        timer: 2000,
        showConfirmButton: false
      });

      this.router.navigate(['/survey-analysis']);
    } catch (error) {
      console.error('Erreur suppression:', error);
      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: 'Impossible de supprimer l\'analyse'
      });
      this.processing.set(false);
    }
  }

  edit(): void {
    const analysis = this.analysis();
    if (analysis) {
      this.router.navigate(['/survey-analysis', analysis.id, 'edit']);
    }
  }

  goBack(): void {
    this.router.navigate(['/survey-analysis']);
  }

  // ===== HELPERS =====

  formatDate(date: Date | string | null | undefined): string {
    if (!date) return 'Non publié';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  formatNumber(num: number): string {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  }

  statusBadgeClass(): string {
    return this.analysis()?.isPublished ? 'status-published' : 'status-draft';
  }

  statusLabel(): string {
    return this.analysis()?.isPublished ? 'PUBLIÉ' : 'BROUILLON';
  }

  canPublish(): boolean {
    return !this.analysis()?.isPublished && !this.processing();
  }

  canUnpublish(): boolean {
    return this.analysis()?.isPublished === true && !this.processing();
  }
}
