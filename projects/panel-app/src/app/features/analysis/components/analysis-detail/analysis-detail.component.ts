// ================================================================
// COMPONENT - ANALYSIS DETAIL (PANEL)
// projects/panel-app/src/app/features/analysis/components/analysis-detail/analysis-detail.component.ts
// ================================================================

import { Component, OnInit, HostListener, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MarkdownModule } from 'ngx-markdown';

import { PanelAnalysisService, AnalysisCardData } from '../../services/panel-analysis.service';
import { SocialService } from '@services/social/social.service';
import { TargetType } from '@services/social/enums/social.enums';
import { ToastService } from '@services/toast/toast.service';
import {CommentSheetComponent} from '@shared/components/comment-sheet/comment-sheet.component';

@Component({
  selector: 'app-analysis-detail',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatDividerModule,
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

  // Scroll Listener pour FAB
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

        // Vérifier le statut du like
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
      // Rollback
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
      panelClass: 'comment-bottom-sheet',
      backdropClass: 'comment-sheet-backdrop'
    });

    sheetRef.afterDismissed().subscribe((result) => {
      if (result?.commentAdded) {
        this.commentCount.update(c => c + 1);
      }
    });
  }

  async share() {
    if (!this.analysis()) return;

    const shareData = {
      title: this.analysis()!.title,
      text: `Découvrez cette analyse : ${this.analysis()!.title}`,
      url: window.location.href
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        this.toastService.success('🔗 Analyse partagée');
      } else {
        await navigator.clipboard.writeText(window.location.href);
        this.toastService.success('🔗 Lien copié !');
      }
    } catch (error) {
      if ((error as any).name !== 'AbortError') {
        console.error('Error sharing:', error);
      }
    }
  }

  goBack() {
    this.router.navigate(['/analysis']);
  }

  goToSurvey(surveyId: number) {
    this.router.navigate(['/surveys', surveyId]);
  }

  // ============================================
  // Getters
  // ============================================

  get categoryIcon(): string {
    const analysis = this.analysis();
    if (!analysis?.survey?.category) return '📊';

    const icon = analysis.survey.category.icon;
    if (icon) return icon;

    // Fallback avec mapping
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

  formatNumber(num: number): string {
    if (num < 1000) return num.toString();
    if (num < 1000000) return `${(num / 1000).toFixed(1)}k`;
    return `${(num / 1000000).toFixed(1)}M`;
  }

  get engagementRate(): number {
    const analysis = this.analysis();
    if (!analysis || !analysis.viewCount || analysis.viewCount === 0) return 0;

    const totalEngagement = this.likeCount() + this.commentCount() + (analysis.shareCount || 0);
    return Math.round((totalEngagement / analysis.viewCount) * 100);
  }
}


