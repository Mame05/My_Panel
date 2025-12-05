// ================================================================
// COMPONENT - ANALYSIS DETAIL (VERSION SIMPLIFIÉE)
// projects/panel-app/src/app/features/analysis/components/analysis-detail/analysis-detail.component.ts
// ================================================================

import { Component, OnInit, HostListener, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MarkdownModule } from 'ngx-markdown';

import { PanelAnalysisService, AnalysisCardData } from '../../services/panel-analysis.service';
import { SocialService } from '@services/social/social.service';
import { TargetType } from '@services/social/enums/social.enums';
import { ToastService } from '@services/toast/toast.service';
import { CommentSheetComponent } from '@shared/components/comment-sheet/comment-sheet.component';
import { ShareSheetComponent } from '@shared/components/share-sheet/share-sheet.component';

@Component({
  selector: 'app-analysis-detail',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MarkdownModule
  ],
  templateUrl: './analysis-detail.component.html',
  styleUrls: ['./analysis-detail.component.scss']
})
export class AnalysisDetailComponent implements OnInit {
  private analysisService = inject(PanelAnalysisService);
  private socialService = inject(SocialService);
  private toastService = inject(ToastService);
  private bottomSheet = inject(MatBottomSheet);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  // Signals
  analysis = signal<AnalysisCardData | null>(null);
  isLoading = signal(true);
  isLiked = signal(false);
  isLiking = signal(false);
  likeCount = signal(0);
  commentCount = signal(0);
  showScrollTop = signal(false);

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.loadAnalysis(id);
    }
  }

  @HostListener('window:scroll')
  onWindowScroll() {
    this.showScrollTop.set(window.scrollY > 300);
  }

  scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ============================================
  // Chargement
  // ============================================

  loadAnalysis(id: number) {
    this.isLoading.set(true);

    this.analysisService.getOne(id).subscribe({
      next: async (data) => {
        this.analysis.set(data);
        this.likeCount.set(data.likeCount);
        this.commentCount.set(data.commentCount);

        if (data.userHasLiked !== undefined) {
          this.isLiked.set(data.userHasLiked);
        } else {
          await this.checkLikeStatus(id);
        }

        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading analysis:', error);
        this.toastService.error('Analyse introuvable');
        this.router.navigate(['/analysis']);
        this.isLoading.set(false);
      }
    });
  }

  async checkLikeStatus(analysisId: number) {
    try {
      const response = await this.socialService.checkLikeStatus(
        TargetType.SURVEY_ANALYSIS,
        analysisId
      ).toPromise();

      if (response) {
        this.isLiked.set(response.isLiked);
      }
    } catch (error) {
      console.debug('Could not check like status:', error);
    }
  }

  // ============================================
  // Actions
  // ============================================

  async toggleLike() {
    if (this.isLiking() || !this.analysis()) return;

    this.isLiking.set(true);
    const previousState = this.isLiked();
    const previousCount = this.likeCount();

    // Optimistic UI
    this.isLiked.set(!this.isLiked());
    this.likeCount.set(this.likeCount() + (this.isLiked() ? 1 : -1));

    try {
      const response = await this.socialService.toggleLike({
        targetType: TargetType.SURVEY_ANALYSIS,
        targetId: this.analysis()!.id
      }).toPromise();

      if (response) {
        this.isLiked.set(response.liked);
        this.likeCount.set(response.likeCount);

        this.toastService.success(
          this.isLiked() ? '❤️ Ajouté aux favoris' : 'Retiré des favoris'
        );
      }
    } catch (error) {
      this.isLiked.set(previousState);
      this.likeCount.set(previousCount);
      this.toastService.error('Erreur lors du like');
    } finally {
      this.isLiking.set(false);
    }
  }

  openComments() {
    if (!this.analysis()) return;

    const sheetRef = this.bottomSheet.open(CommentSheetComponent, {
      data: {
        targetType: TargetType.SURVEY_ANALYSIS,
        targetId: this.analysis()!.id,
        title: this.analysis()!.title
      },
      panelClass: 'comment-bottom-sheet'
    });

    sheetRef.afterDismissed().subscribe((result) => {
      if (result?.commentAdded) {
        this.commentCount.update(c => c + 1);
      }
      if (result?.commentDeleted) {
        this.commentCount.update(c => Math.max(0, c - 1));
      }
    });
  }

  share() {
    if (!this.analysis()) return;

    const category = this.analysis()?.survey?.category;

    this.bottomSheet.open(ShareSheetComponent, {
      data: {
        title: this.analysis()!.title,
        description: `Découvrez cette analyse sur AfrikSurvey`,
        url: window.location.href,
        hashtags: ['AfrikSurvey', 'Analyse', category?.name || 'Sondage']
      },
      panelClass: 'share-bottom-sheet'
    });
  }

  goBack() {
    this.router.navigate(['/analysis']);
  }

  goToSurvey(surveyId: number) {
    this.router.navigate(['/surveys', surveyId]);
  }

  // ============================================
  // ✅ NOUVEAUX GETTERS SIMPLIFIÉS
  // ============================================

  /**
   * Badge "En tendance" si trending_score > 50
   */
  get isTrending(): boolean {
    const analysis = this.analysis();
    return (analysis?.trendingScore || 0) > 50;
  }

  /**
   * Badge "Populaire" si popularity_score > 500
   */
  get isPopular(): boolean {
    const analysis = this.analysis();
    return (analysis?.popularityScore || 0) > 500;
  }

  /**
   * Afficher la section insight si pertinent
   */
  get hasInsight(): boolean {
    return this.isTrending || this.isPopular || this.commentCount() > 10;
  }

  /**
   * Titre de l'insight contextuel
   */
  get insightTitle(): string {
    if (this.isTrending) {
      return '🔥 Analyse en tendance';
    }
    if (this.commentCount() > 10) {
      return '💬 Discussion active';
    }
    if (this.isPopular) {
      return '⭐ Analyse populaire';
    }
    return '';
  }

  /**
   * Texte explicatif de l'insight
   */
  get insightText(): string {
    if (this.isTrending) {
      return 'Cette analyse génère beaucoup d\'intérêt ces dernières 24h !';
    }
    if (this.commentCount() > 10) {
      return `${this.commentCount()} personnes ont partagé leur avis. Rejoignez la conversation !`;
    }
    if (this.isPopular) {
      return 'Cette analyse fait partie des plus appréciées de la communauté.';
    }
    return '';
  }

  // ============================================
  // Getters existants
  // ============================================

  get categoryIcon(): string {
    const analysis = this.analysis();
    if (!analysis?.survey?.category) return '📊';

    const icon = analysis.survey.category.icon;
    if (icon) return icon;

    const categoryName = analysis.survey.category.name?.toLowerCase() || '';
    const iconMap: Record<string, string> = {
      'tech': '💻', 'technology': '💻', 'technologie': '💻',
      'health': '🏥', 'santé': '🏥', 'sante': '🏥',
      'education': '📚', 'éducation': '📚',
      'finance': '💰',
      'entertainment': '🎬', 'divertissement': '🎬',
      'sports': '⚽', 'sport': '⚽',
      'food': '🍔', 'alimentation': '🍔'
    };

    return iconMap[categoryName] || '📊';
  }

  formatDate(date: Date | string | null | undefined): string {
    if (!date) return '';

    const d = new Date(date);
    return d.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  /**
   * ✅ NOUVEAU : Date relative plus humaine
   */
  formatRelativeDate(date: Date | string | null | undefined): string {
    if (!date) return '';

    const d = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays < 7) return `Il y a ${diffDays}j`;
    if (diffDays < 30) return `Il y a ${Math.floor(diffDays / 7)} sem.`;

    return d.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short'
    });
  }

  formatNumber(num: number): string {
    if (num < 1000) return num.toString();
    if (num < 1000000) return `${(num / 1000).toFixed(1)}k`;
    return `${(num / 1000000).toFixed(1)}M`;
  }
}
