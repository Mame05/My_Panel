// ================================================================
// SOCIAL DASHBOARD COMPONENT - STYLE IDENTIQUE USERS LIST
// ================================================================

import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatBadgeModule } from '@angular/material/badge';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatRippleModule } from '@angular/material/core';
import { Subject, takeUntil } from 'rxjs';

import { SocialService, Comment } from 'projects/shared-services/src/lib/social/social.service';
import { RealtimeStats } from 'projects/shared-services/src/lib/social/social.service';


@Component({
  selector: 'admin-social-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatMenuModule,
    MatDividerModule,
    MatBadgeModule,
    MatProgressBarModule,
    MatRippleModule
  ],
  templateUrl: './social-dashboard.component.html',
  styleUrls: ['./social-dashboard.component.scss']
})
export class SocialDashboardComponent implements OnInit, OnDestroy {
  private readonly socialService = inject(SocialService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroy$ = new Subject<void>();

  // Ajouter un nouveau signal pour les stats globales
  globalStats = signal<any>({
    totalComments: 0,
    totalLikes: 0
  });

  realtimeData = signal<RealtimeStats>({
    activeSessions: 0,
    commentsToday: 0,
    likesToday: 0,
    pendingModeration: 0,
    flaggedComments: 0,
    recentActivity: []
  });

  // State Signals
  isLoading = signal(true);
  allComments = signal<Comment[]>([]);
  selectedTab = signal(0);
  contributorsPeriod = signal<'week' | 'month' | 'all'>('month');
  realtimeStats = signal<any>({});
  onlineUsers = signal(0);
  lastUpdate = new Date();

  // Auto-refresh interval
  private refreshInterval?: any;

  // Computed Properties
  realTimeStats = computed(() => {
    const comments = this.allComments();
    const global = this.globalStats();
    const rtStats = this.realtimeStats();

    return {
      totalComments: global.totalComments || comments.length,
      totalLikes: global.totalLikes || 0,
      uniqueContributors: global.uniqueContributors || new Set(comments.map(c => c.user_id)).size,  // ✅ Priorité backend
      avgLikesPerComment: (global.totalComments || comments.length) > 0
        ? (global.totalLikes || 0) / (global.totalComments || comments.length)
        : 0,
      onlineUsers: rtStats.onlineUsers || 0,
      pendingModeration: rtStats.pendingModeration || 0,
      commentsToday: rtStats.commentsToday || 0,
      likesToday: rtStats.likesToday || 0
    };
  });

  todayGrowth = computed(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayComments = this.allComments().filter(c =>
      new Date(c.created_at) >= today
    );

    return {
      comments: todayComments.length,
      likes: todayComments.reduce((sum, c) => sum + (c.like_count || 0), 0)
    };
  });

  engagementRate = computed(() => {
    const stats = this.realTimeStats();
    return stats.totalComments > 0 ? (stats.totalLikes / stats.totalComments) * 100 : 0;
  });

  recentComments = computed(() => {
    return this.allComments()
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 8);
  });

  topContributors = computed(() => {
    const global = this.globalStats();

    // ✅ Priorité aux données backend
    if (global.topContributors && global.topContributors.length > 0) {
      return global.topContributors.map((contributor: any) => ({
        user_id: contributor.user.id,
        author: {
          id: contributor.user.id,
          name: contributor.user.name,
          level: contributor.user.level
        },
        commentCount: contributor.commentCount,
        totalLikes: contributor.likeCount,
        engagementScore: contributor.totalEngagement,
        engagementPercentage: Math.min(100, Math.round((contributor.likeCount / Math.max(contributor.commentCount, 1)) * 20))
      }));
    }

    // Fallback frontend si backend échoue
    const comments = this.allComments();
    const contributorMap = new Map();

    comments.forEach(comment => {
      const userId = comment.user_id;
      if (!contributorMap.has(userId)) {
        contributorMap.set(userId, {
          user_id: userId,
          author: comment.author,
          commentCount: 0,
          totalLikes: 0
        });
      }

      const contributor = contributorMap.get(userId);
      contributor.commentCount++;
      contributor.totalLikes += comment.like_count || 0;
    });

    return Array.from(contributorMap.values())
      .map(contributor => ({
        ...contributor,
        engagementScore: Math.round(contributor.totalLikes + (contributor.commentCount * 2)),
        engagementPercentage: Math.min(100, Math.round((contributor.totalLikes / Math.max(contributor.commentCount, 1)) * 20))
      }))
      .sort((a, b) => b.engagementScore - a.engagementScore)
      .slice(0, 6);
  });

  ngOnInit(): void {
    this.loadDashboardData();
    this.setupAutoRefresh();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.clearAutoRefresh();
  }

  private setupAutoRefresh(): void {
    // Refresh toutes les 30 secondes pour les stats temps réel
    this.refreshInterval = setInterval(() => {
      this.loadRealtimeStats();
    }, 30000);
  }

  private clearAutoRefresh(): void {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
    }
  }

  private loadDashboardData(): void {
    this.isLoading.set(true);

    Promise.all([
      this.socialService.getAllCommentsGlobal(1000, 0).toPromise(),
      this.socialService.getGlobalStats().toPromise(),  // ✅ AJOUTER
      this.loadRealtimeStats()
    ]).then(([commentsResponse, statsResponse]) => {
      if (commentsResponse) {
        this.allComments.set(commentsResponse.comments);
      }

      // ✅ AJOUTER : Stocker les stats globales
      if (statsResponse) {
        this.globalStats.set({
          totalComments: statsResponse.totalComments,
          totalLikes: statsResponse.totalLikes,
          uniqueContributors: statsResponse.uniqueContributors,  // ✅ AJOUTER
          topContributors: statsResponse.topContributors
        });
      }

      this.lastUpdate = new Date();
      this.isLoading.set(false);
    }).catch(error => {
      console.error('Erreur chargement dashboard:', error);
      this.snackBar.open('Erreur lors du chargement des données', 'Fermer', {
        duration: 5000
      });
      this.isLoading.set(false);
    });
  }

  private async loadRealtimeStats(): Promise<void> {
    try {
      const stats = await this.socialService.getRealtimeStats().toPromise();

      if (stats) {
        this.realtimeData.set(stats);

        // Mettre à jour aussi realtimeStats pour compatibilité
        this.realtimeStats.set({
          commentsToday: stats.commentsToday,
          likesToday: stats.likesToday,
          pendingModeration: stats.pendingModeration,
          onlineUsers: stats.activeSessions
        });

        this.onlineUsers.set(stats.activeSessions);
      }

      console.log('✅ Stats temps réel chargées:', stats);

    } catch (error) {
      console.error('❌ Erreur stats temps réel:', error);
    }
  }

  // Ajouter cette méthode utilitaire
  getActivityIcon(type: string): string {
    return type === 'comment' ? 'chat_bubble' : 'favorite';
  }

  getActivityLabel(type: string): string {
    return type === 'comment' ? 'a commenté sur' : 'a aimé';
  }

  refreshData(): void {
    this.loadDashboardData();
    this.snackBar.open('Données actualisées', '', { duration: 2000 });
  }

  onTabChange(index: number): void {
    this.selectedTab.set(index);
  }

  setContributorsPeriod(period: 'week' | 'month' | 'all'): void {
    this.contributorsPeriod.set(period);
  }

  exportData(): void {
    this.snackBar.open('Export en cours...', '', { duration: 2000 });
    // Implémenter l'export ici
  }

  // Méthodes utilitaires
  getCommentsByType(type: string): number {
    return this.allComments().filter(c => c.target_type === type).length;
  }

  getTypePercentage(type: string): number {
    const total = this.allComments().length;
    const count = this.getCommentsByType(type);
    return total > 0 ? Math.round((count / total) * 100) : 0;
  }

  getModerationStats(): any {
    const comments = this.allComments();
    const approved = comments.filter(c => c.is_approved && !c.is_flagged).length;
    const pending = comments.filter(c => !c.is_approved && !c.is_flagged).length;
    const flagged = comments.filter(c => c.is_flagged).length;

    return {
      approved,
      pending,
      flagged,
      total: comments.length
    };
  }

  getModerationPercentage(): number {
    const stats = this.getModerationStats();
    return stats.total > 0 ? Math.round((stats.pending / stats.total) * 100) : 0;
  }

  getAvatarColor(userId: number): string {
    const colors = [
      'linear-gradient(135deg, #f97316 0%, #fb923c 100%)',
      'linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)',
      'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
      'linear-gradient(135deg, #8b5cf6 0%, #a78bfa 100%)',
      'linear-gradient(135deg, #ef4444 0%, #f87171 100%)'
    ];
    return colors[userId % colors.length];
  }

  getContributorGradient(index: number): string {
    if (index === 0) return 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)';
    if (index === 1) return 'linear-gradient(135deg, #9ca3af 0%, #6b7280 100%)';
    if (index === 2) return 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)';
    return this.getAvatarColor(index);
  }

  getAuthorInitials(name: string): string {
    return name.split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  getTargetIcon(type: string): string {
    switch (type) {
      case 'user_survey': return 'poll';
      case 'survey_analysis': return 'analytics';
      default: return 'help_outline';
    }
  }

  getTargetLabel(type: string): string {
    switch (type) {
      case 'user_survey': return 'Sondage';
      case 'survey_analysis': return 'Analyse';
      default: return 'Contenu';
    }
  }

  trackByCommentId(index: number, comment: Comment): number {
    return comment.id;
  }

  trackByContributorId(index: number, contributor: any): number {
    return contributor.user_id;
  }
}
