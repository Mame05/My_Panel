// projects/panel-app/src/app/features/dashboard/dashboard.component.ts
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

import {
  DashboardService,
  DashboardStats,
  OverviewDto,
  SurveyListsDto,
  BannerProfileDto,
  BannerInfoDto,
  ProfilingCheckDto,
  PublicInformationDto
} from '@services/dashboard/dashboard.service';
import { AuthService } from '@services/auth/auth.service';
import {finalize, forkJoin, Observable, of} from 'rxjs';
import {BadgeProgressBarComponent} from 'shared-ui';
import {BadgeUnlockCardComponent} from '@shared/components/badges/badge-unlock-card/badge-unlock-card.component';
import {SurveyCardComponent} from '@shared/components/survey-card/survey-card.component';
import {catchError} from 'rxjs/operators';
import {AnalysisCardComponent} from '@shared/components/analysis-card/analysis-card.component';

// ✅ NOUVEAU : Import du PanelSurveysService
import {PanelSurveyListItem, PanelSurveysService} from '@panel/features/surveys/panel-surveys.service';
import {AvatarUploadComponent} from '@panel/features/profile/components/avatar-upload.component';

// ✨ NOUVELLES INTERFACES pour les nouvelles fonctionnalités
export interface UserBadgeProgress {
  unlockedCount: number;
  totalBadges: number;
  recentBadges: Array<{
    id: number;
    badge: {
      id: number;
      name: string;
      description: string | null;
      icon: string | null;
      rarity: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
    };
    unlockedAt: Date;
  }>;
}

export interface LatestSurvey {
  id: number;
  title: string;
  description: string | null;
  category: string;
  estimatedDuration: number;
  rewardPoints: number;
  rewardXp: number;
  views: number;
  completionRate: number;
  publishedAt: Date;
}

export interface LatestAnalysis {
  id: number;
  title: string;
  excerpt: string;
  surveyTitle: string;
  isAiGenerated: boolean;
  views: number;
  likes: number;
  comments: number;
  publishedAt: Date;
}

export interface LatestUpdates {
  latestSurvey: LatestSurvey | null;
  latestAnalysis: LatestAnalysis | null;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatTooltipModule,
    MatSnackBarModule,
    BadgeProgressBarComponent,
    AnalysisCardComponent,
    SurveyCardComponent,
    BadgeUnlockCardComponent,
    AvatarUploadComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  private router = inject(Router);
  private dashboardService = inject(DashboardService);
  private authService = inject(AuthService);
  private snackBar = inject(MatSnackBar);

  // ✅ NOUVEAU : Injection du PanelSurveysService
  private surveysService = inject(PanelSurveysService);

  // State
  loading = signal(true);
  stats = signal<DashboardStats | null>(null);
  overview = signal<OverviewDto | null>(null);
  lists = signal<SurveyListsDto | null>(null);
  bannerProfile = signal<BannerProfileDto | null>(null);
  bannerInfo = signal<BannerInfoDto | null>(null);
  profiling = signal<ProfilingCheckDto | null>(null);
  publicInfo = signal<PublicInformationDto | null>(null);
  recentActivity = signal<any[] | null>(null);
  pointsHistory = signal<Array<{ month: string; points: number }> | null>(null);

  // ✨ NOUVEAUX SIGNALS pour les nouvelles fonctionnalités
  badgeProgress = signal<UserBadgeProgress | null>(null);
  latestUpdates = signal<LatestUpdates | null>(null);

  // ✅ NOUVEAU : Signal pour les sondages éligibles depuis PanelSurveysService
  eligibleSurveys = signal<any[]>([]);

  // Getter currentUser
  currentUser = computed(() => this.authService.currentUser);

  // Computed
  xpProgress = computed(() => {
    const s = this.stats();
    if (!s) return 0;
    const denom = s.gamification.nextLevelXp || 1;
    return Math.min(100, (s.gamification.xp / denom) * 100);
  });

  profileProgress = computed(() => this.stats()?.profile.completionRate || 0);

  canWithdraw = computed(() => (this.stats()?.earnings.availablePoints || 0) >= 5000);

  // ✅ MODIFIÉ : Utiliser le nouveau signal eligibleSurveys au lieu de stats
  adaptedEligibleSurveys = computed(() => {
    return this.eligibleSurveys();
  });

  // ✅ NOUVEAU : Adapter le dernier sondage
  adaptedLatestSurvey = computed(() => {
    try {
      const updates = this.latestUpdates();
      if (!updates || !updates.latestSurvey) {
        console.log('📰 No latest survey yet');
        return null;
      }

      const survey = updates.latestSurvey;
      console.log('📰 Adapting latest survey:', survey.id);

      return {
        id: survey.id,
        title: survey.title || '',
        description: survey.description || '',
        status: 'active',
        points_reward: survey.rewardPoints || 0,
        xp_reward: survey.rewardXp || 0,
        estimated_duration: survey.estimatedDuration || 0,
        published_at: survey.publishedAt
          ? new Date(survey.publishedAt).toISOString()
          : new Date().toISOString(),
        expires_at: undefined,
        priority: 10,
        view_count: survey.views || 0,
        completion_rate: survey.completionRate || 0,
        category: {
          id: 0,
          key: typeof survey.category === 'string' ? survey.category.toLowerCase() : 'general',
          name: typeof survey.category === 'string' ? survey.category : 'Général',
          icon: this.getCategoryIcon(typeof survey.category === 'string' ? survey.category : undefined),
          color: '#6B7280',
          is_active: true,
          sort_order: 0
        },
        _count: {
          user_surveys: 0,
          likes: 0,
          comments: 0,
          shares: 0,
        },
        my_status: 'none' as const,
        my_progress: 0,
        my_quality_score: null,
        is_new: this.isNew(survey.publishedAt),
        slots_remaining: null,
        can_participate: true,
      };
    } catch (error) {
      console.error('❌ Error in adaptedLatestSurvey:', error);
      return null;
    }
  });

  // ✅ NOUVEAU : Adapter l'analyse pour le composant
  adaptedLatestAnalysis = computed(() => {
    const analysis = this.latestUpdates()?.latestAnalysis;
    if (!analysis) return null;

    return {
      id: analysis.id,
      title: analysis.title,
      content: analysis.excerpt || '',
      isPublished: true,
      aiGenerated: analysis.isAiGenerated || false,
      viewCount: analysis.views || 0,
      likeCount: analysis.likes || 0,
      commentCount: analysis.comments || 0,
      shareCount: 0,
      popularityScore: 0,
      trendingScore: 0,
      createdAt: analysis.publishedAt || new Date(),
      updatedAt: analysis.publishedAt || new Date(),
      publishedAt: analysis.publishedAt,
      survey: {
        id: 0,
        title: analysis.surveyTitle || '',
        category: {
          id: 0,
          name: 'Général',
          icon: '📊'
        }
      },
    };
  });

  ngOnInit(): void {
    this.loadAll();
    this.loadEligibleSurveys(); // ✅ NOUVEAU : Charger les sondages éligibles

    // timeout anti-overlay
    setTimeout(() => this.loading.set(false), 8000);
  }

  private safe<T>(obs: Observable<T>, fallback: T) {
    return obs.pipe(
      catchError(err => {
        console.error('[Dashboard] API error:', err);
        return of(fallback);
      })
    );
  }

  private loadAll(): void {
    this.loading.set(true);

    forkJoin({
      stats:         this.safe(this.dashboardService.getDashboardStats(), null),
      overview:      this.safe(this.dashboardService.getOverview(), null),
      lists:         this.safe(this.dashboardService.getSurveyLists(), null),
      bannerProfile: this.safe(this.dashboardService.getBannerProfile(), null),
      bannerInfo:    this.safe(this.dashboardService.getBannerInfo(), null),
      profiling:     this.safe(this.dashboardService.getProfilingCheck(), null),
      publicInfo:    this.safe(this.dashboardService.getPublicInformation(), null),
      recentActivity:this.safe(this.dashboardService.getRecentActivity(), [] as any[]),
      pointsHistory: this.safe(this.dashboardService.getPointsHistory(), []),
      badgeProgress: this.safe(this.dashboardService.getUserBadgeProgress(), {
        unlockedCount: 0, totalBadges: 0, recentBadges: []
      }),
      latestUpdates: this.safe(this.dashboardService.getLatestUpdates(), {
        latestSurvey: null, latestAnalysis: null
      })
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.stats.set(res.stats);
          this.overview.set(res.overview);
          this.lists.set(res.lists);
          this.bannerProfile.set(res.bannerProfile);
          this.bannerInfo.set(res.bannerInfo);
          this.profiling.set(res.profiling);
          this.publicInfo.set(res.publicInfo);
          this.recentActivity.set(res.recentActivity);
          this.pointsHistory.set(res.pointsHistory);
          this.badgeProgress.set(res.badgeProgress as any);
          this.latestUpdates.set(res.latestUpdates as any);

          console.log('🏆 Badge Progress:', res.badgeProgress);
        },
        error: (err) => {
          console.error('Erreur chargement dashboard:', err);
          this.snackBar.open('Erreur lors du chargement du tableau de bord', 'Fermer', { duration: 3000 });
        }
      });
  }

  // ✅ NOUVELLE MÉTHODE : Charger les sondages éligibles avec PanelSurveysService
  private loadEligibleSurveys(): void {
    console.log('🔍 Loading eligible surveys from PanelSurveysService...');

    this.surveysService.list({
      page: 1,
      limit: 6,
      status: 'available', // Seulement les sondages non faits
      sort: 'published_at',
      order: 'desc'
    }).subscribe({
      next: (response) => {
        console.log('✅ Eligible surveys loaded:', response.data.length);
        this.eligibleSurveys.set(response.data || []);
      },
      error: (error) => {
        console.error('❌ Error loading eligible surveys:', error);
        this.eligibleSurveys.set([]);
      }
    });
  }

  refresh(): void {
    this.dashboardService.refreshDashboard();
    this.loadAll();
    this.loadEligibleSurveys(); // ✅ NOUVEAU : Recharger aussi les sondages éligibles
  }

  // Actions
  copyReferralCode(): void {
    const code = this.stats()?.referral.code;
    if (!code) return;
    navigator.clipboard.writeText(code);
    this.snackBar.open('Code copié !', 'OK', { duration: 2000 });
  }

  startSurvey(survey: PanelSurveyListItem | number): void {
    const id = typeof survey === 'number' ? survey : survey.id;
    this.router.navigate(['/surveys', id, 'take']);
  }

  accept(userSurveyId: number) {
    this.dashboardService.acceptSurvey(userSurveyId).subscribe({
      next: () => {
        this.snackBar.open('Sondage accepté', 'OK', { duration: 2000 });
        this.refresh();
      },
      error: () => {
        this.snackBar.open("Échec de l'acceptation", 'Fermer', { duration: 3000 });
      }
    });
  }

  decline(userSurveyId: number) {
    this.dashboardService.declineSurvey(userSurveyId).subscribe({
      next: () => {
        this.snackBar.open('Sondage décliné', 'OK', { duration: 2000 });
        this.refresh();
      },
      error: () => this.snackBar.open('Échec du déclin', 'Fermer', { duration: 3000 })
    });
  }

  goToPayments(): void {
    this.router.navigate(['/payments']);
  }

  goToProfile(): void {
    this.router.navigate(['/profile']);
  }

  goToSurveys(): void {
    this.router.navigate(['/surveys']);
  }

  goToReferral(): void {
    this.router.navigate(['/referral']);
  }

  goToBadges(): void {
    this.router.navigate(['/rewards/badges']);
  }

  readAnalysis(analysisId: number): void {
    this.router.navigate(['/analyses', analysisId]);
  }

  continueActivity(activity: any): void {
    if (activity.survey?.id) {
      this.router.navigate(['/surveys', activity.survey.id, 'take']);
    }
  }

  getRelativeTime(date: string | Date): string {
    const now = new Date();
    const activityDate = new Date(date);
    const diffMs = now.getTime() - activityDate.getTime();
    const diffMinutes = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMinutes < 1) return "À l'instant";
    if (diffMinutes < 60) return `Il y a ${diffMinutes}min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays < 7) return `Il y a ${diffDays}j`;
    if (diffDays < 30) return `Il y a ${Math.floor(diffDays / 7)} sem`;
    return `Il y a ${Math.floor(diffDays / 30)} mois`;
  }

  isNew(date: string | Date): boolean {
    const now = new Date();
    const itemDate = new Date(date);
    const diffDays = Math.floor((now.getTime() - itemDate.getTime()) / 86400000);
    return diffDays < 3;
  }

  getBadgeRarityEmoji(rarity: string): string {
    const rarityMap: Record<string, string> = {
      'COMMON': '🎖️',
      'RARE': '💎',
      'EPIC': '⚡',
      'LEGENDARY': '🏆'
    };
    return rarityMap[rarity.toUpperCase()] || '🎖️';
  }

  getBadgeRarityClass(rarity: string): string {
    return `rarity-${rarity.toLowerCase()}`;
  }

  formatNumber(num: number): string {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return new Intl.NumberFormat('fr-FR').format(num);
  }

  formatDuration(minutes: number): string {
    if (minutes < 60) return `${minutes}min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h${mins}` : `${hours}h`;
  }

  trackById = (_: number, item: any) => item?.id ?? item;

  private getCategoryIcon(category: string | undefined): string {
    if (!category) return '📊';

    const categoryIcons: Record<string, string> = {
      'tech': '💻',
      'technology': '💻',
      'technologie': '💻',
      'health': '🏥',
      'santé': '🏥',
      'sante': '🏥',
      'education': '📚',
      'éducation': '📚',
      'finance': '💰',
      'entertainment': '🎬',
      'divertissement': '🎬',
      'sports': '⚽',
      'sport': '⚽',
      'food': '🍔',
      'alimentation': '🍔',
      'travel': '✈️',
      'voyage': '✈️',
      'politics': '🏛️',
      'politique': '🏛️',
      'environment': '🌍',
      'environnement': '🌍'
    };

    return categoryIcons[category.toLowerCase()] || '📊';
  }

  handleReadAnalysis(analysis: any): void {
    this.router.navigate(['/analysis', analysis.id]);
  }

  handleLikeAnalysis(event: { analysis: any; liked: boolean }): void {
    console.log('Analysis liked:', event);
  }

  handleCommentAnalysis(analysis: any): void {
    console.log('Comment on analysis:', analysis);
  }

  handleShareAnalysis(analysis: any): void {
    console.log('Share analysis:', analysis);
  }

  adaptedRecentBadges = computed(() => {
    const progress = this.badgeProgress();
    if (!progress || !progress.recentBadges) return [];

    return progress.recentBadges.map(item => ({
      badge: {
        id: item.badge.id,
        name: item.badge.name,
        description: item.badge.description,
        icon: item.badge.icon,
        image_url: null,
        color: this.getBadgeRarityColor(item.badge.rarity),
        rarity: item.badge.rarity.toLowerCase() as 'common' | 'rare' | 'epic' | 'legendary',
        xp_required: 0,
        earned_at: new Date(item.unlockedAt)
      },
      xpAwarded: 0
    }));
  });

  private getBadgeRarityColor(rarity: string): string {
    const colors: Record<string, string> = {
      'COMMON': '#9ca3af',
      'RARE': '#3b82f6',
      'EPIC': '#8b5cf6',
      'LEGENDARY': '#f59e0b'
    };
    return colors[rarity.toUpperCase()] || '#9ca3af';
  }

  onAvatarUpdated(newAvatarUrl: string) {
    console.log('🖼️ Avatar updated in dashboard:', newAvatarUrl);
    // Optionnel : Rafraîchir les stats
    this.refresh();
  }


}
