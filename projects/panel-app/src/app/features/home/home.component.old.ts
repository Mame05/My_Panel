// ================================================================
// HOME PAGE COMPONENT - VERSION AVEC TENANT SERVICE
// projects/panel-app/src/app/features/home/home.component.ts
// ================================================================
// ✅ MODIF: Utilise TenantService pour XP/Level/Points par tenant
// ================================================================

import { Component, OnInit, HostListener, inject, signal, computed, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatBadgeModule } from '@angular/material/badge';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';

import { SurveyCardComponent } from '@shared/components/survey-card/survey-card.component';
import { AnalysisCardComponent } from '@shared/components/analysis-card/analysis-card.component';
import { BadgeCardComponent, BadgeProgressBarComponent } from 'shared-ui';

import { PanelRewardsService, UserBadge, Badge } from '../rewards/services/panel-rewards.service';
import { PanelSurveysService, PanelSurveyListItem } from '../surveys/panel-surveys.service';
import { PanelAnalysisService, AnalysisCardData } from '../analysis/services/panel-analysis.service';
import { TenantService } from '@services/tenant/tenant.service';  // ✅ AJOUT

// ================================================================
// CONSTANTES XP (identiques au backend et autres composants)
// ================================================================
const LEVEL_CONFIG = {
  XP_PER_LEVEL: 100,
  MAX_LEVEL: 999,
};

// Feed Item Types
export type FeedItemType =
  | 'new_survey'
  | 'new_analysis'
  | 'trending_analysis'
  | 'popular_survey'
  | 'in_progress_reminder'
  | 'badge_unlocked'
  | 'recent_badges';

export interface FeedItem {
  id: string;
  type: FeedItemType;
  data: any;
  timestamp: Date;
  priority: number;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatBadgeModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    SurveyCardComponent,
    AnalysisCardComponent,
    BadgeCardComponent,
    BadgeProgressBarComponent
  ],
  templateUrl: './home.component.old.html',
  styleUrls: ['./home.component.old.scss']
})
export class HomeComponentOld implements OnInit {
  // Services
  private rewardsService = inject(PanelRewardsService);
  private surveysService = inject(PanelSurveysService);
  private analysisService = inject(PanelAnalysisService);
  private tenantService = inject(TenantService);  // ✅ AJOUT
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  // Signals - État principal
  loading = signal(true);
  refreshing = signal(false);
  loadingMore = signal(false);
  error = signal<string | null>(null);

  // User Data
  userProfile = signal<any>(null);

  // Sections Data
  featuredSurveys = signal<PanelSurveyListItem[]>([]);
  latestSurveys = signal<PanelSurveyListItem[]>([]);
  inProgressSurveys = signal<PanelSurveyListItem[]>([]);
  completedSurveys = signal<PanelSurveyListItem[]>([]);

  // Badges
  recentBadges = signal<UserBadge[]>([]);
  allBadges = signal<any>(null);

  // Analyses
  trendingAnalyses = signal<AnalysisCardData[]>([]);
  recentAnalyses = signal<AnalysisCardData[]>([]);

  // Feed Items
  feedItems = signal<FeedItem[]>([]);
  currentFeedPage = signal(1);
  hasMoreFeed = signal(true);

  // Stats
  surveyStats = signal<any>(null);

  // Pull-to-refresh
  private isPulling = false;
  pullDistance = signal(0);

  pullDistanceTransform = computed(() => {
    const distance = this.pullDistance();
    return Math.min(distance, 80);
  });

  // Scroll state
  showScrollTop = signal(false);

  // ================================================================
  // ✅ COMPUTED - XP/LEVEL/POINTS DU TENANT (via TenantService)
  // ================================================================

  /** XP total du tenant */
  currentXp = computed(() => this.tenantService.xp());

  /** Niveau du tenant */
  currentLevel = computed(() => this.tenantService.level());

  /** Points disponibles du tenant */
  availablePoints = computed(() => this.tenantService.availablePoints());

  /** Points totaux du tenant */
  points = computed(() => this.tenantService.totalPoints());

  /** Sondages complétés sur ce tenant */
  totalSurveysCompleted = computed(() => {
    // Priorité: TenantService, sinon userProfile, sinon completedSurveys
    const tenantCompleted = this.tenantService.surveysCompleted();
    if (tenantCompleted > 0) return tenantCompleted;
    return this.userProfile()?.stats?.surveysCompleted || this.completedSurveys().length;
  });

  /** XP pour le prochain niveau (seuil) */
  nextLevelXp = computed(() => {
    return this.currentLevel() * LEVEL_CONFIG.XP_PER_LEVEL;
  });

  /** Pourcentage de progression vers le prochain niveau */
  levelProgress = computed(() => {
    return this.tenantService.xpProgress();
  });

  // ================================================================
  // COMPUTED - USER PROFILE (données non-XP)
  // ================================================================

  userInitials = computed(() => {
    const name = this.fullName();
    if (!name) return '??';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  });

  firstName = computed(() => {
    const name = this.fullName();
    return name.split(' ')[0] || 'Utilisateur';
  });

  streak = computed(() => {
    return this.userProfile()?.stats?.loginStreak || 0;
  });

  fullName = computed(() => {
    return this.userProfile()?.user?.name || '';
  });

  // ===== COMPUTED - SURVEYS STATS =====

  totalSurveysAvailable = computed(() => {
    return this.latestSurveys().length;
  });

  totalSurveysInProgress = computed(() => {
    return this.inProgressSurveys().length;
  });

  totalPointsEarned = computed(() => {
    // ✅ Utilise TenantService
    return this.tenantService.totalPoints();
  });

  totalBadgesEarned = computed(() => {
    return this.allBadges()?.stats?.totalEarned || 0;
  });

  // ===== COMPUTED - BADGES SECTION =====

  badgesStats = computed(() => {
    const badges = this.allBadges();
    if (!badges) return null;

    const stats = badges.stats || {};
    const earned = badges.earned || [];
    const available = badges.available || [];

    const totalAvailable = stats.totalAvailable || available.length || 0;
    const totalEarned = stats.totalEarned || earned.length || 0;
    const completionPercentage = totalAvailable > 0
      ? Math.round((totalEarned / totalAvailable) * 100)
      : 0;

    return {
      totalEarned,
      totalAvailable,
      completionPercentage,
      completionRate: stats.completionRate || completionPercentage,
      recentlyEarned: this.recentBadges().length,
      nextBadge: this.getNextBadgeToUnlock(),
      rarityBreakdown: stats.rareityBreakdown || {}
    };
  });

  private getNextBadgeToUnlock(): Badge | null {
    const badges = this.allBadges();
    if (!badges?.available || !badges?.earned) return null;

    const currentXp = this.currentXp();
    const earnedIds = badges.earned.map((e: UserBadge) => e.badge_id);
    const locked = badges.available.filter((b: Badge) => !earnedIds.includes(b.id));

    if (locked.length === 0) return null;

    const futureUnlockable = locked
      .filter((b: Badge) => b.xp_required > currentXp)
      .sort((a: Badge, b: Badge) => a.xp_required - b.xp_required);

    if (futureUnlockable.length > 0) {
      return futureUnlockable[0];
    }

    const sortedByXp = locked.sort((a: Badge, b: Badge) => a.xp_required - b.xp_required);
    return sortedByXp[0];
  }

  nextBadgeProgress = computed(() => {
    const stats = this.badgesStats();
    if (!stats?.nextBadge) return 0;

    const currentXp = this.currentXp();
    const requiredXp = stats.nextBadge.xp_required;

    if (requiredXp === 0) return 0;

    const progress = Math.min((currentXp / requiredXp) * 100, 100);
    return Math.round(progress);
  });

  earnedBadges = computed(() => {
    return this.recentBadges();
  });

  hasEarnedBadges = computed(() => {
    return this.earnedBadges().length > 0;
  });

  latestSurveysPreview = computed(() => {
    return this.latestSurveys().slice(0, 3);
  });

  // ===== LIFECYCLE =====

  ngOnInit() {
    // ✅ AJOUT: Charger le balance du tenant si pas encore chargé
    if (!this.tenantService.balanceLoaded()) {
      this.tenantService.loadBalance().subscribe({
        next: (balance) => {
          console.log('💰 Home: Tenant balance loaded:', balance);
        },
        error: (err) => {
          console.error('❌ Home: Error loading tenant balance:', err);
        }
      });
    }

    this.loadAllData();
    this.setupPullToRefresh();
  }

  // ===== SCROLL DETECTION =====

  @HostListener('window:scroll', ['$event'])
  onScroll() {
    this.showScrollTop.set(window.scrollY > 300);

    if (this.isNearBottom() && !this.loadingMore() && this.hasMoreFeed()) {
      this.loadMoreFeed();
    }
  }

  private isNearBottom(): boolean {
    const threshold = 200;
    const scrollPosition = window.innerHeight + window.scrollY;
    const bottomPosition = document.documentElement.scrollHeight - threshold;
    return scrollPosition >= bottomPosition;
  }

  // ===== PULL-TO-REFRESH SETUP =====

  private setupPullToRefresh() {
    if (typeof window === 'undefined') return;

    let startY = 0;
    let currentY = 0;

    const handleTouchStart = (e: TouchEvent) => {
      if (window.scrollY === 0) {
        startY = e.touches[0].clientY;
        this.isPulling = true;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!this.isPulling || window.scrollY > 0) return;

      currentY = e.touches[0].clientY;
      const diff = currentY - startY;

      if (diff > 0 && diff < 150) {
        this.pullDistance.set(diff);
        e.preventDefault();
      }
    };

    const handleTouchEnd = () => {
      if (this.pullDistance() > 80) {
        this.refresh();
      }
      this.pullDistance.set(0);
      this.isPulling = false;
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
  }

  // ===== DATA LOADING =====

  async loadAllData() {
    this.loading.set(true);
    this.error.set(null);

    try {
      await Promise.all([
        this.loadUserProfile(),
        this.loadFeaturedSurveys(),
        this.loadLatestSurveys(),
        this.loadInProgressSurveys(),
        this.loadCompletedSurveys(),
        this.loadSurveyStats(),
        this.loadBadges(),
        this.loadRecentBadges(),
        this.loadTrendingAnalyses(),
        this.loadRecentAnalyses(),
        this.buildFeed()
      ]);

      // ✅ LOG pour debug - compare données globales vs tenant
      console.log('📊 Home XP Data:', {
        fromUserProfile: {
          xp: this.userProfile()?.xp?.current,
          level: this.userProfile()?.user?.level,
          points: this.userProfile()?.points?.available,
        },
        fromTenantService: {
          xp: this.currentXp(),
          level: this.currentLevel(),
          points: this.availablePoints(),
        },
        note: 'TenantService = données spécifiques au tenant'
      });

    } catch (error) {
      console.error('Error loading home data:', error);
      this.error.set('Erreur lors du chargement des données');
    } finally {
      this.loading.set(false);
    }
  }

  async loadUserProfile() {
    try {
      const profile = await this.rewardsService.getMyProfile().toPromise();
      if (profile) {
        this.userProfile.set(profile);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  }

  async loadFeaturedSurveys() {
    try {
      const response = await this.surveysService.list({
        page: 1,
        limit: 2,
        status: 'available',
        sort: 'published_at',
        order: 'desc'
      }).toPromise();

      if (response?.data && response.data.length > 0) {
        this.featuredSurveys.set(response.data);
      }
    } catch (error) {
      console.error('Error loading featured surveys:', error);
    }
  }

  async loadLatestSurveys() {
    try {
      const response = await this.surveysService.list({
        page: 1,
        limit: 6,
        status: 'all',
        sort: 'published_at',
        order: 'desc'
      }).toPromise();

      if (response?.data) {
        this.latestSurveys.set(response.data);
      }
    } catch (error) {
      console.error('Error loading latest surveys:', error);
    }
  }

  async loadInProgressSurveys() {
    try {
      const response = await this.surveysService.list({
        page: 1,
        limit: 10,
        status: 'in_progress',
        sort: 'published_at',
        order: 'desc'
      }).toPromise();

      if (response?.data) {
        this.inProgressSurveys.set(response.data);
      }
    } catch (error) {
      console.error('Error loading in-progress surveys:', error);
    }
  }

  async loadCompletedSurveys() {
    try {
      const response = await this.surveysService.list({
        page: 1,
        limit: 10,
        status: 'completed',
        sort: 'published_at',
        order: 'desc'
      }).toPromise();

      if (response?.data) {
        this.completedSurveys.set(response.data);
      }
    } catch (error) {
      console.error('Error loading completed surveys:', error);
    }
  }

  async loadSurveyStats() {
    try {
      const stats = await this.surveysService.getMyStats().toPromise();
      if (stats) {
        this.surveyStats.set(stats);
      }
    } catch (error) {
      console.error('Error loading survey stats:', error);
    }
  }

  async loadBadges() {
    try {
      const badgesData = await this.rewardsService.getMyBadges().toPromise();
      if (badgesData) {
        this.allBadges.set(badgesData);
      }
    } catch (error) {
      console.error('Error loading badges:', error);
    }
  }

  async loadRecentBadges() {
    try {
      const badgesData = await this.rewardsService.getMyBadges().toPromise();
      if (badgesData?.earned) {
        const allEarned = badgesData.earned
          .filter(b => b.badge)
          .sort((a, b) => new Date(b.earned_at).getTime() - new Date(a.earned_at).getTime());

        this.recentBadges.set(allEarned);
      }
    } catch (error) {
      console.error('Error loading recent badges:', error);
    }
  }

  async loadTrendingAnalyses() {
    try {
      const response = await this.analysisService.getTrending(3).toPromise();
      if (response?.data) {
        this.trendingAnalyses.set(response.data);
      }
    } catch (error) {
      console.error('Error loading trending analyses:', error);
    }
  }

  async loadRecentAnalyses() {
    try {
      const response = await this.analysisService.getRecent(3).toPromise();
      if (response?.data) {
        this.recentAnalyses.set(response.data);
      }
    } catch (error) {
      console.error('Error loading recent analyses:', error);
    }
  }

  async buildFeed(page = 1) {
    const items: FeedItem[] = [];

    try {
      // 1. Nouveaux sondages (3 max)
      const newSurveys = await this.surveysService.list({
        page,
        limit: 3,
        status: 'available',
        sort: 'published_at',
        order: 'desc'
      }).toPromise();

      if (newSurveys?.data) {
        newSurveys.data.forEach((survey, index) => {
          items.push({
            id: `survey-${survey.id}-${page}`,
            type: 'new_survey',
            data: survey,
            timestamp: new Date(survey.published_at || Date.now()),
            priority: 8 - index
          });
        });
      }

      // 2. Analyses trending (2 max) - Page 1 uniquement
      if (page === 1) {
        const trendingAnalyses = await this.analysisService.getTrending(2).toPromise();

        if (trendingAnalyses?.data) {
          trendingAnalyses.data.forEach((analysis, index) => {
            items.push({
              id: `analysis-trending-${analysis.id}`,
              type: 'trending_analysis',
              data: analysis,
              timestamp: new Date(analysis.publishedAt || Date.now()),
              priority: 7 - index
            });
          });
        }
      }

      // 3. Nouvelles analyses (2 max)
      const recentAnalyses = await this.analysisService.getRecent(2).toPromise();

      if (recentAnalyses?.data) {
        recentAnalyses.data.forEach((analysis, index) => {
          items.push({
            id: `analysis-recent-${analysis.id}-${page}`,
            type: 'new_analysis',
            data: analysis,
            timestamp: new Date(analysis.createdAt),
            priority: 6 - index
          });
        });
      }

      // 4. Sondage populaire (1) - Page 1 uniquement
      if (page === 1) {
        const popularSurveys = await this.surveysService.list({
          page: 1,
          limit: 1,
          status: 'available',
          sort: 'popular',
          order: 'desc'
        }).toPromise();

        if (popularSurveys?.data && popularSurveys.data.length > 0) {
          items.push({
            id: `survey-popular-${popularSurveys.data[0].id}`,
            type: 'popular_survey',
            data: popularSurveys.data[0],
            timestamp: new Date(popularSurveys.data[0].published_at || Date.now()),
            priority: 5
          });
        }
      }

      // 5. Reminder sondages en cours (page 1 uniquement)
      if (page === 1) {
        const inProgress = this.inProgressSurveys();
        if (inProgress.length > 0) {
          items.push({
            id: `reminder-in-progress`,
            type: 'in_progress_reminder',
            data: { surveys: inProgress },
            timestamp: new Date(),
            priority: 4
          });
        }
      }

      // 6. Recent badges (page 1 uniquement)
      if (page === 1) {
        const recent = this.recentBadges();
        if (recent.length > 0) {
          items.push({
            id: `recent-badges`,
            type: 'recent_badges',
            data: { badges: recent },
            timestamp: new Date(),
            priority: 6.5
          });
        }
      }

      // 7. Trier par priorité puis timestamp
      items.sort((a, b) => {
        if (a.priority !== b.priority) {
          return b.priority - a.priority;
        }
        return b.timestamp.getTime() - a.timestamp.getTime();
      });

      if (page === 1) {
        this.feedItems.set(items);
      } else {
        this.feedItems.update(current => [...current, ...items]);
      }

      this.hasMoreFeed.set(items.length >= 5);

    } catch (error) {
      console.error('Error building feed:', error);
    }
  }

  async loadMoreFeed() {
    if (this.loadingMore() || !this.hasMoreFeed()) return;

    this.loadingMore.set(true);
    const nextPage = this.currentFeedPage() + 1;

    await this.buildFeed(nextPage);

    this.currentFeedPage.set(nextPage);
    this.loadingMore.set(false);
  }

  async refresh() {
    if (this.refreshing()) return;

    this.refreshing.set(true);
    this.currentFeedPage.set(1);
    this.hasMoreFeed.set(true);

    // ✅ AJOUT: Recharger le balance du tenant
    this.tenantService.reloadBalance().subscribe();

    await this.loadAllData();

    this.refreshing.set(false);
  }

  // ===== ACTIONS =====

  startSurvey(survey: PanelSurveyListItem) {
    this.router.navigate(['/surveys', survey.id, 'take']);
  }

  continueSurvey(survey: PanelSurveyListItem) {
    this.router.navigate(['/surveys', survey.id, 'take']);
  }

  viewResults(survey: PanelSurveyListItem) {
    this.router.navigate(['/surveys', survey.id, 'results']);
  }

  readAnalysis(analysis: AnalysisCardData) {
    this.router.navigate(['/analysis', analysis.id]);
  }

  viewBadge(badgeId: number) {
    this.router.navigate(['/rewards/badges']);
  }

  navigateTo(path: string) {
    this.router.navigate([path]);
  }

  scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ===== UTILITIES =====

  formatXp(xp: number): string {
    if (xp >= 1000) {
      return `${(xp / 1000).toFixed(1)}k`;
    }
    return xp.toString();
  }

  formatNumber(num: number): string {
    return new Intl.NumberFormat('fr-FR').format(num);
  }

  formatTime(date: Date): string {
    const now = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "À l'instant";
    if (minutes < 60) return `Il y a ${minutes} min`;
    if (hours < 24) return `Il y a ${hours}h`;
    if (days < 7) return `Il y a ${days}j`;

    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short'
    });
  }

  getRarityColor(rarity: string): string {
    const colors: Record<string, string> = {
      common: '#9ca3af',
      rare: '#3b82f6',
      epic: '#8b5cf6',
      legendary: '#f59e0b'
    };
    return colors[rarity] || '#9ca3af';
  }
}
