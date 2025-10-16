// ================================================================
// HOME PAGE COMPONENT - VERSION ENRICHIE & RESPONSIVE
// projects/panel-app/src/app/features/home/home.component.ts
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


import { PanelRewardsService, UserBadge } from '../rewards/services/panel-rewards.service';
import { PanelSurveysService, PanelSurveyListItem } from '../surveys/panel-surveys.service';
import { PanelAnalysisService, AnalysisCardData } from '../analysis/services/panel-analysis.service';
import {BadgeCardComponent} from 'shared-ui';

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
    BadgeCardComponent
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {
  // Services
  private rewardsService = inject(PanelRewardsService);
  private surveysService = inject(PanelSurveysService);
  private analysisService = inject(PanelAnalysisService);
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
  featuredSurvey = signal<PanelSurveyListItem | null>(null);
  latestSurveys = signal<PanelSurveyListItem[]>([]);
  inProgressSurveys = signal<PanelSurveyListItem[]>([]);
  completedSurveys = signal<PanelSurveyListItem[]>([]);

  // Recent badges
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
  streak = signal(0);

  // Pull-to-refresh
  private isPulling = false;
  pullDistance = signal(0);

  // Computed for pull distance (max 80px)
  pullDistanceTransform = computed(() => {
    const distance = this.pullDistance();
    return Math.min(distance, 80);
  });

  // Scroll state
  showScrollTop = signal(false);

  // Computed
  levelProgress = computed(() => {
    const profile = this.userProfile();
    if (!profile?.user?.xp || !profile?.user?.next_level_xp) return 0;

    const xp = profile.user.xp;
    const nextLevelXp = profile.user.next_level_xp;

    return Math.min((xp / nextLevelXp) * 100, 100);
  });

  currentLevel = computed(() => this.userProfile()?.user?.level || 1);
  currentXp = computed(() => this.userProfile()?.user?.xp || 0);
  nextLevelXp = computed(() => this.userProfile()?.user?.next_level_xp || 100);
  points = computed(() => this.userProfile()?.user?.total_points || 0);
  availablePoints = computed(() => this.userProfile()?.user?.available_points || 0);

  // Computed stats
  totalSurveysCompleted = computed(() => {
    return this.completedSurveys().length;
  });

  totalPointsEarned = computed(() => {
    return this.completedSurveys().reduce((sum, s) => sum + (s.points_reward || 0), 0);
  });

  totalBadgesEarned = computed(() => {
    return this.allBadges()?.stats?.totalEarned || 0;
  });

  // ===== LIFECYCLE =====

  ngOnInit() {
    this.loadAllData();
    this.setupPullToRefresh();
  }

  // ===== SCROLL DETECTION =====

  @HostListener('window:scroll', ['$event'])
  onScroll() {
    // Show/hide scroll to top button
    this.showScrollTop.set(window.scrollY > 300);

    // Infinite scroll detection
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
        this.loadFeaturedSurvey(),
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
        // Calculer le streak depuis les stats si disponible
        this.streak.set(0);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  }

  async loadFeaturedSurvey() {
    try {
      const response = await this.surveysService.list({
        page: 1,
        limit: 1,
        status: 'available',
        sort: 'published_at',
        order: 'desc'
      }).toPromise();

      if (response?.data && response.data.length > 0) {
        this.featuredSurvey.set(response.data[0]);
      }
    } catch (error) {
      console.error('Error loading featured survey:', error);
    }
  }

  async loadLatestSurveys() {
    try {
      const response = await this.surveysService.list({
        page: 1,
        limit: 6,
        status: 'available',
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
        // Prendre les 3 derniers badges débloqués
        const recent = badgesData.earned
          .sort((a, b) => new Date(b.earned_at).getTime() - new Date(a.earned_at).getTime())
          .slice(0, 3);
        this.recentBadges.set(recent);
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

      // Check if there are more items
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
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "À l'instant";
    if (minutes < 60) return `Il y a ${minutes} min`;
    if (hours < 24) return `Il y a ${hours}h`;
    if (days < 7) return `Il y a ${days}j`;

    return date.toLocaleDateString('fr-FR', {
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
    return colors[rarity] ;
  }
}
