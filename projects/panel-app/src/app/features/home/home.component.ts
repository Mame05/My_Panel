// ================================================================
// HOME PAGE COMPONENT - VERSION FINALE AVEC STATS UTILES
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
import { BadgeCardComponent, BadgeProgressBarComponent } from 'shared-ui';

import { PanelRewardsService, UserBadge, Badge } from '../rewards/services/panel-rewards.service';
import { PanelSurveysService, PanelSurveyListItem } from '../surveys/panel-surveys.service';
import { PanelAnalysisService, AnalysisCardData } from '../analysis/services/panel-analysis.service';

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

  // ===== COMPUTED - USER PROFILE =====

  levelProgress = computed(() => {
    const profile = this.userProfile();
    if (!profile?.xp) return 0;

    // ✅ Utiliser xp.percentage directement
    return Math.min(profile.xp.percentage || 0, 100);
  });

  /**
   * Niveau actuel
   */
  currentLevel = computed(() => {
    return this.userProfile()?.user?.level || 1;
  });


  /**
   * XP actuel
   */
  currentXp = computed(() => {
    return this.userProfile()?.xp?.current || 0;  // ✅ xp.current
  });


  /**
   * XP requis pour le prochain niveau
   */
  nextLevelXp = computed(() => {
    const profile = this.userProfile();
    if (!profile?.xp) return 100;

    // ✅ CALCUL CORRECT
    const current = profile.xp.current || 0;
    const requirement = profile.xp.nextLevelRequirement || 50;

    // Le prochain niveau = XP actuel + requirement
    return current + requirement;
  });


  /**
   * Points totaux
   */
  points = computed(() => {
    return this.userProfile()?.points?.total || 0;  // ✅ points.total
  });


  /**
   * Points disponibles
   */
  availablePoints = computed(() => {
    return this.userProfile()?.points?.available || 0;  // ✅ points.available
  });

  /**
   * Initiales pour l'avatar
   */
  userInitials = computed(() => {
    const name = this.fullName();
    if (!name) return '??';

    const parts = name.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  });


  /**
   * Prénom uniquement (extrait du name)
   */
  firstName = computed(() => {
    const name = this.fullName();
    return name.split(' ')[0] || 'Utilisateur';
  });


  /**
   * Streak (jours consécutifs)
   */
  streak = computed(() => {
    return this.userProfile()?.stats?.loginStreak || 0;  // ✅ stats.loginStreak
  });


  /**
   * Nom complet de l'utilisateur
   */
  fullName = computed(() => {
    return this.userProfile()?.user?.name || '';  // ✅ user.name
  });

  // ===== COMPUTED - SURVEYS STATS (UTILES) =====

  /**
   * Nombre de sondages disponibles (nouveaux à faire)
   */
  totalSurveysAvailable = computed(() => {
    return this.latestSurveys().length;
  });

  /**
   * Nombre de sondages en cours (non terminés)
   */
  totalSurveysInProgress = computed(() => {
    return this.inProgressSurveys().length;
  });

  /**
   * Nombre de sondages complétés
   */
  totalSurveysCompleted = computed(() => {
    // ✅ UTILISER stats.surveysCompleted de l'API
    return this.userProfile()?.stats?.surveysCompleted || this.completedSurveys().length;
  });



  /**
   * Total points gagnés (depuis les sondages complétés)
   */
  totalPointsEarned = computed(() => {
    return this.userProfile()?.points?.total || 0;  // ✅ Correction
  });

  /**
   * Total badges débloqués
   */
  totalBadgesEarned = computed(() => {
    return this.allBadges()?.stats?.totalEarned || 0;
  });
  // ===== COMPUTED - BADGES SECTION =====

  /**
   * Statistiques badges pour la section progression
   */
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

  /**
   * Trouver le prochain badge à débloquer (basé sur XP)
   */
  private getNextBadgeToUnlock(): Badge | null {
    const badges = this.allBadges();
    if (!badges?.available || !badges?.earned) return null;

    const currentXp = this.currentXp();

    // IDs des badges déjà débloqués
    const earnedIds = badges.earned.map((e: UserBadge) => e.badge_id);

    // Badges non encore débloqués
    const locked = badges.available.filter((b: Badge) => !earnedIds.includes(b.id));

    if (locked.length === 0) return null;

    // Trouver le badge le plus proche en termes d'XP
    const futureUnlockable = locked
      .filter((b: Badge) => b.xp_required > currentXp)
      .sort((a: Badge, b: Badge) => a.xp_required - b.xp_required);

    if (futureUnlockable.length > 0) {
      return futureUnlockable[0];
    }

    // Sinon, retourner le badge avec le plus petit XP requis
    const sortedByXp = locked.sort((a: Badge, b: Badge) => a.xp_required - b.xp_required);
    return sortedByXp[0];
  }

  /**
   * Progress pour le prochain badge (0-100)
   */
  nextBadgeProgress = computed(() => {
    const stats = this.badgesStats();
    if (!stats?.nextBadge) return 0;

    const currentXp = this.currentXp();
    const requiredXp = stats.nextBadge.xp_required;

    if (requiredXp === 0) return 0;

    const progress = Math.min((currentXp / requiredXp) * 100, 100);
    return Math.round(progress);
  });

  /**
   * Badges déjà débloqués (tous)
   */
  earnedBadges = computed(() => {
    return this.recentBadges();
  });

  /**
   * Y a-t-il des badges débloqués ?
   */
  hasEarnedBadges = computed(() => {
    return this.earnedBadges().length > 0;
  });

  // ===== LIFECYCLE =====

  ngOnInit() {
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

      // ✅ AJOUTEZ CE LOG
      console.log('🔍 STRUCTURE DU PROFIL:', {
        raw: profile,
        hasUser: !!profile?.user,
        hasFirstname: !!profile?.user?.firstname,
        firstname: profile?.user?.firstname,
        hasDirectFirstname: !!(profile as any)?.firstname,
        directFirstname: (profile as any)?.firstname
      });

      if (profile) {
        this.userProfile.set(profile);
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
        limit: 6,  // ✅ On charge 6 sondages
        status: 'all',
        sort: 'published_at',
        order: 'desc'
      }).toPromise();

      // ✅ AJOUTEZ CE LOG
      console.log('📋 LATEST SURVEYS RESPONSE:', {
        hasData: !!response?.data,
        count: response?.data?.length || 0,
        surveys: response?.data
      });

      if (response?.data) {
        this.latestSurveys.set(response.data);
      }
    } catch (error) {
      console.error('❌ Error loading latest surveys:', error);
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
        // Prendre TOUS les badges débloqués (pas seulement les 3 derniers)
        const allEarned = badgesData.earned
          .filter(b => b.badge) // S'assurer que badge existe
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


  /**
   * Preview des 3 premiers sondages pour la home
   */
  latestSurveysPreview = computed(() => {
    const surveys = this.latestSurveys();
    console.log('🔍 latestSurveysPreview:', {
      totalSurveys: surveys.length,
      preview: surveys.slice(0, 3)
    });
    return surveys.slice(0, 3);
  });


}
