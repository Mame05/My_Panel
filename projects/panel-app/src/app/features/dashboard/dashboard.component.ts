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
import { finalize, forkJoin, Observable, of } from 'rxjs';
import { BadgeProgressBarComponent } from 'shared-ui';
import { BadgeUnlockCardComponent } from '@shared/components/badges/badge-unlock-card/badge-unlock-card.component';
import { SurveyCardComponent } from '@shared/components/survey-card/survey-card.component';
import { catchError } from 'rxjs/operators';
import { AnalysisCardComponent } from '@shared/components/analysis-card/analysis-card.component';

// ✅ IMPORTS DES SERVICES DIRECTS
import { PanelSurveyListItem, PanelSurveysService } from '@panel/features/surveys/panel-surveys.service';
import { PanelAnalysisService, AnalysisCardData } from '@panel/features/analysis/services/panel-analysis.service';
import { AvatarUploadComponent } from '@panel/features/profile/components/avatar-upload.component';

// ✅ INTERFACE SIMPLIFIÉE pour les badges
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

  // ✅ SERVICES DIRECTS (comme dans vos autres pages)
  private surveysService = inject(PanelSurveysService);
  private analysisService = inject(PanelAnalysisService);

  // ===== STATE SIGNALS =====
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
  badgeProgress = signal<UserBadgeProgress | null>(null);

  // ✅ SIGNALS DIRECTS (comme dans vos autres pages)
  eligibleSurveys = signal<PanelSurveyListItem[]>([]);
  latestAnalysis = signal<AnalysisCardData | null>(null);

  // ===== COMPUTED =====
  currentUser = computed(() => this.authService.currentUser);

  xpProgress = computed(() => {
    const s = this.stats();
    if (!s) return 0;
    const denom = s.gamification.nextLevelXp || 1;
    return Math.min(100, (s.gamification.xp / denom) * 100);
  });

  profileProgress = computed(() => this.stats()?.profile.completionRate || 0);

  canWithdraw = computed(() => (this.stats()?.earnings.availablePoints || 0) >= 5000);

  // ✅ SIMPLIFIÉ : Prendre le premier sondage éligible
  adaptedLatestSurvey = computed(() => {
    const surveys = this.eligibleSurveys();
    if (!surveys || surveys.length === 0) {
      console.log('📰 No eligible surveys');
      return null;
    }
    console.log('📰 Using first eligible survey:', surveys[0].id);
    return surveys[0];
  });

  // ✅ SIMPLIFIÉ : Adapter les badges pour le composant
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

  // ===== LIFECYCLE =====
  ngOnInit(): void {
    this.loadAll();
    this.loadEligibleSurveys();     // ✅ Charger les sondages
    this.loadLatestAnalysis();      // ✅ Charger la dernière analyse

    // Timeout anti-overlay
    setTimeout(() => this.loading.set(false), 8000);
  }

  // ===== CHARGEMENT DES DONNÉES =====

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

          console.log('🏆 Badge Progress:', res.badgeProgress);
        },
        error: (err) => {
          console.error('Erreur chargement dashboard:', err);
          this.snackBar.open('Erreur lors du chargement du tableau de bord', 'Fermer', { duration: 3000 });
        }
      });
  }

  // ✅ NOUVELLE MÉTHODE : Charger les sondages éligibles
  private loadEligibleSurveys(): void {
    console.log('🔍 Loading eligible surveys from PanelSurveysService...');

    this.surveysService.list({
      page: 1,
      limit: 6,
      status: 'all',
      sort: 'published_at',
      order: 'desc'
    }).subscribe({
      next: (response) => {
        console.log('✅ Eligible surveys loaded:', response.data.length);
        if (response.data.length > 0) {
          console.log('📊 First survey:', response.data[0]);
        }
        this.eligibleSurveys.set(response.data || []);
      },
      error: (error) => {
        console.error('❌ Error loading eligible surveys:', error);
        this.eligibleSurveys.set([]);
      }
    });
  }

  // ✅ NOUVELLE MÉTHODE : Charger la dernière analyse
  private loadLatestAnalysis(): void {
    console.log('🔍 Loading latest analysis from PanelAnalysisService...');

    this.analysisService.getAll({
      sortBy: 'recent',
      page: 1,
      limit: 1
    }).subscribe({
      next: (response) => {
        if (response.data && response.data.length > 0) {
          console.log('✅ Latest analysis loaded:', response.data[0]);
          this.latestAnalysis.set(response.data[0]);
        } else {
          console.log('📰 No analysis found');
          this.latestAnalysis.set(null);
        }
      },
      error: (error) => {
        console.error('❌ Error loading latest analysis:', error);
        this.latestAnalysis.set(null);
      }
    });
  }

  // ===== ACTIONS =====

  refresh(): void {
    this.dashboardService.refreshDashboard();
    this.loadAll();
    this.loadEligibleSurveys();
    this.loadLatestAnalysis();
  }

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

  shareUrl = 'https://app-paneliste.netlify.app/';
  goToReferral() {
    const shareData = {
      title: 'Découvre cette plateforme incroyable !',
      text: 'Clique ici pour t’inscrire :',
      url: this.shareUrl
    };

    if (navigator.share) {
      navigator.share(shareData)
        .catch((error) => console.log("Partage annulé", error));
    } else {
      // Ordinateur → on va vers la page de partage
      this.router.navigate(['/referral']);
    }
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

  handleReadAnalysis(analysis: AnalysisCardData): void {
    this.router.navigate(['/analysis', analysis.id]);
  }

  handleLikeAnalysis(event: { analysis: AnalysisCardData; liked: boolean }): void {
    console.log('Analysis liked:', event);
  }

  handleCommentAnalysis(analysis: AnalysisCardData): void {
    console.log('Comment on analysis:', analysis);
  }

  handleShareAnalysis(analysis: AnalysisCardData): void {
    console.log('Share analysis:', analysis);
  }

  onAvatarUpdated(newAvatarUrl: string) {
    console.log('🖼️ Avatar updated in dashboard:', newAvatarUrl);
    this.refresh();
  }

  // ===== UTILITAIRES =====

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

  private getBadgeRarityColor(rarity: string): string {
    const colors: Record<string, string> = {
      'COMMON': '#9ca3af',
      'RARE': '#3b82f6',
      'EPIC': '#8b5cf6',
      'LEGENDARY': '#f59e0b'
    };
    return colors[rarity.toUpperCase()] || '#9ca3af';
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
}
