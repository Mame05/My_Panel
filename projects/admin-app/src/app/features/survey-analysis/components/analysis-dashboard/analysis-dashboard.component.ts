// ================================================================
// COMPONENT - ANALYSIS DASHBOARD
// projects/admin-app/src/app/features/survey-analysis/components/analysis-dashboard/analysis-dashboard.component.ts
// ================================================================

import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';

import { SurveyAnalysisService } from '../../services/survey-analysis.service';
import { SurveyAnalysis, AnalysisStats } from '../../models/survey-analysis.model';

interface StatCard {
  title: string;
  value: number;
  icon: string;
  color: string;
  trend?: number;
  subtitle?: string;
}

@Component({
  selector: 'app-analysis-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatChipsModule
  ],
  templateUrl: './analysis-dashboard.component.html',
  styleUrls: ['./analysis-dashboard.component.scss']
})
export class AnalysisDashboardComponent implements OnInit {
  private router = inject(Router);
  private analysisService = inject(SurveyAnalysisService);

  // Signals
  loading = signal(true);
  stats = signal<AnalysisStats | null>(null);
  statCards = signal<StatCard[]>([]);

  ngOnInit(): void {
    this.loadDashboardData();
  }

  // ===== CHARGEMENT DES DONNÉES =====

  private async loadDashboardData(): Promise<void> {
    this.loading.set(true);

    try {
      const stats = await this.analysisService.getStats().toPromise();

      if (stats) {
        this.stats.set(stats);
        this.buildStatCards(stats);
      }
    } catch (error) {
      console.error('Erreur chargement dashboard:', error);
    } finally {
      this.loading.set(false);
    }
  }

  private buildStatCards(stats: AnalysisStats): void {
    const cards: StatCard[] = [
      {
        title: 'Total Analyses',
        value: stats.total,
        icon: 'analytics',
        color: 'blue',
        subtitle: `${stats.published} publiées, ${stats.draft} brouillons`
      },
      {
        title: 'Total Vues',
        value: stats.totalViews,
        icon: 'visibility',
        color: 'purple',
        subtitle: `Moyenne: ${stats.avgViews} vues/analyse`
      },
      {
        title: 'Total Likes',
        value: stats.totalLikes,
        icon: 'favorite',
        color: 'red',
        subtitle: 'Engagements positifs'
      },
      {
        title: 'Total Commentaires',
        value: stats.totalComments,
        icon: 'comment',
        color: 'green',
        subtitle: 'Interactions des panélistes'
      }
    ];

    this.statCards.set(cards);
  }

  // ===== ACTIONS =====

  generateAnalysis(): void {
    this.router.navigate(['/survey-analysis/generate']);
  }

  viewAllAnalyses(): void {
    this.router.navigate(['/survey-analysis']);
  }

  viewAnalysis(id: number): void {
    this.router.navigate(['/survey-analysis', id]);
  }

  // ===== HELPERS =====

  formatNumber(num: number): string {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  }

  formatDate(date: Date | string | null | undefined): string {
    if (!date) return 'Non publié';

    const now = new Date();
    const analysisDate = new Date(date);
    const diffMs = now.getTime() - analysisDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays < 7) return `Il y a ${diffDays}j`;

    return analysisDate.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  getEngagementRate(analysis: SurveyAnalysis): number {
    if (!analysis.viewCount || analysis.viewCount === 0) return 0;
    const totalEngagement = analysis.likeCount + analysis.commentCount + analysis.shareCount;
    return Math.round((totalEngagement / analysis.viewCount) * 100);
  }

  getEngagementClass(rate: number): string {
    if (rate >= 15) return 'engagement-high';
    if (rate >= 8) return 'engagement-medium';
    return 'engagement-low';
  }

  get topAnalyses(): SurveyAnalysis[] {
    return this.stats()?.topAnalyses || [];
  }

  get publishedAnalyses(): SurveyAnalysis[] {
    return this.topAnalyses.filter(a => a.isPublished);
  }

  get draftAnalyses(): SurveyAnalysis[] {
    return this.topAnalyses.filter(a => !a.isPublished);
  }

  get hasAnalyses(): boolean {
    return (this.stats()?.total || 0) > 0;
  }

  get publishRate(): number {
    const stats = this.stats();
    if (!stats || stats.total === 0) return 0;
    return Math.round((stats.published / stats.total) * 100);
  }
}
