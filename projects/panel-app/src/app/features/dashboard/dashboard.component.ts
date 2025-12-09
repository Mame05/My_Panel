// ================================================================
// DASHBOARD COMPONENT - VERSION AVEC TENANT SERVICE
// projects/panel-app/src/app/features/dashboard/dashboard.component.ts
// ================================================================
// ✅ AJOUT MINIMAL: TenantService pour XP/Level/Points par tenant
// ================================================================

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
import { TenantService } from '@services/tenant/tenant.service';  // ✅ AJOUT
import { finalize, forkJoin, Observable, of } from 'rxjs';
import { BadgeProgressBarComponent } from 'shared-ui';
import { BadgeUnlockCardComponent } from '@shared/components/badges/badge-unlock-card/badge-unlock-card.component';
import { SurveyCardComponent } from '@shared/components/survey-card/survey-card.component';
import { catchError } from 'rxjs/operators';
import { AnalysisCardComponent } from '@shared/components/analysis-card/analysis-card.component';

import { PanelSurveyListItem, PanelSurveysService } from '@panel/features/surveys/panel-surveys.service';
import { PanelAnalysisService, AnalysisCardData } from '@panel/features/analysis/services/panel-analysis.service';
import { AvatarUploadComponent } from '@panel/features/profile/components/avatar-upload.component';

// ================================================================
// CONSTANTES DE CONFIGURATION XP/NIVEAU
// ================================================================
const LEVEL_CONFIG = {
  XP_PER_LEVEL: 100,
  MAX_LEVEL: 999,
};

// Interface pour les badges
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

// Interface pour les données de progression XP calculées
export interface XpProgressData {
  currentXp: number;
  currentLevel: number;
  xpInCurrentLevel: number;
  xpRequiredForLevel: number;
  xpToNextLevel: number;
  progressPercentage: number;
  nextLevel: number;
  nextLevelThreshold: number;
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
  private tenantService = inject(TenantService);  // ✅ AJOUT
  private snackBar = inject(MatSnackBar);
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
  eligibleSurveys = signal<PanelSurveyListItem[]>([]);
  latestAnalysis = signal<AnalysisCardData | null>(null);

  // ===== COMPUTED - User =====
  currentUser = computed(() => this.authService.currentUser);

  // ================================================================
  // ✅ COMPUTED - DONNÉES DU TENANT (XP/Level/Points spécifiques au tenant)
  // ================================================================

  /** XP total du tenant (utilise TenantService) */
  tenantXp = computed(() => this.tenantService.xp());

  /** Niveau du tenant (utilise TenantService) */
  tenantLevel = computed(() => this.tenantService.level());

  /** Points disponibles du tenant */
  tenantAvailablePoints = computed(() => this.tenantService.availablePoints());

  /** Points totaux du tenant */
  tenantTotalPoints = computed(() => this.tenantService.totalPoints());

  /** Sondages complétés sur ce tenant */
  tenantSurveysCompleted = computed(() => this.tenantService.surveysCompleted());

  // ================================================================
  // LOGIQUE DE CALCUL XP/NIVEAU (utilise données TENANT)
  // ================================================================

  /**
   * Calcule toutes les données de progression XP
   * ✅ MODIFIÉ: Utilise tenantXp() au lieu de stats().gamification.xp
   */
  xpProgressData = computed((): XpProgressData => {
    // ✅ Utiliser les données du tenant
    const currentXp = this.tenantXp();

    if (currentXp === 0) {
      return {
        currentXp: 0,
        currentLevel: 1,
        xpInCurrentLevel: 0,
        xpRequiredForLevel: LEVEL_CONFIG.XP_PER_LEVEL,
        xpToNextLevel: LEVEL_CONFIG.XP_PER_LEVEL,
        progressPercentage: 0,
        nextLevel: 2,
        nextLevelThreshold: LEVEL_CONFIG.XP_PER_LEVEL,
      };
    }

    const calculatedLevel = Math.min(
      Math.floor(currentXp / LEVEL_CONFIG.XP_PER_LEVEL) + 1,
      LEVEL_CONFIG.MAX_LEVEL
    );

    const xpAtLevelStart = (calculatedLevel - 1) * LEVEL_CONFIG.XP_PER_LEVEL;
    const xpInCurrentLevel = currentXp - xpAtLevelStart;
    const xpRequiredForLevel = LEVEL_CONFIG.XP_PER_LEVEL;
    const xpToNextLevel = xpRequiredForLevel - xpInCurrentLevel;
    const progressPercentage = Math.round((xpInCurrentLevel / xpRequiredForLevel) * 100);
    const nextLevel = calculatedLevel < LEVEL_CONFIG.MAX_LEVEL ? calculatedLevel + 1 : calculatedLevel;
    const nextLevelThreshold = calculatedLevel * LEVEL_CONFIG.XP_PER_LEVEL;

    return {
      currentXp,
      currentLevel: calculatedLevel,
      xpInCurrentLevel,
      xpRequiredForLevel,
      xpToNextLevel,
      progressPercentage: Math.min(progressPercentage, 100),
      nextLevel,
      nextLevelThreshold,
    };
  });

  /** Pourcentage de progression pour la barre */
  xpProgress = computed(() => this.xpProgressData().progressPercentage);

  /** Niveau calculé */
  calculatedLevel = computed(() => this.xpProgressData().currentLevel);

  /** XP dans le niveau actuel */
  xpInLevel = computed(() => this.xpProgressData().xpInCurrentLevel);

  /** XP manquant pour le prochain niveau */
  xpToNextLevel = computed(() => this.xpProgressData().xpToNextLevel);

  /** Prochain niveau */
  nextLevel = computed(() => this.xpProgressData().nextLevel);

  /** Seuil XP du prochain niveau */
  nextLevelThreshold = computed(() => this.xpProgressData().nextLevelThreshold);

  // ================================================================
  // AUTRES COMPUTED (inchangés - utilisent stats() pour données non-tenant)
  // ================================================================

  profileProgress = computed(() => this.stats()?.profile.completionRate || 0);

  canWithdraw = computed(() => this.tenantAvailablePoints() >= 5000);  // ✅ Utilise tenant

  adaptedLatestSurvey = computed(() => {
    const surveys = this.eligibleSurveys();
    if (!surveys || surveys.length === 0) {
      return null;
    }
    return surveys[0];
  });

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
    this.loadEligibleSurveys();
    this.loadLatestAnalysis();

    // ✅ AJOUT: Charger le balance du tenant
    if (!this.tenantService.balanceLoaded()) {
      this.tenantService.loadBalance().subscribe();
    }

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

          // ✅ LOG pour debug - compare données globales vs tenant
          console.log('📊 Dashboard XP Data:', {
            fromDashboardService: {
              xp: res.stats?.gamification.xp,
              level: res.stats?.gamification.level,
            },
            fromTenantService: {
              xp: this.tenantXp(),
              level: this.tenantLevel(),
              points: this.tenantAvailablePoints(),
            },
            note: 'TenantService = données spécifiques au tenant'
          });
        },
        error: (err) => {
          console.error('Erreur chargement dashboard:', err);
          this.snackBar.open('Erreur lors du chargement du tableau de bord', 'Fermer', { duration: 3000 });
        }
      });
  }

  private loadEligibleSurveys(): void {
    this.surveysService.list({
      page: 1,
      limit: 6,
      status: 'all',
      sort: 'published_at',
      order: 'desc'
    }).subscribe({
      next: (response) => {
        this.eligibleSurveys.set(response.data || []);
      },
      error: (error) => {
        console.error('❌ Error loading eligible surveys:', error);
        this.eligibleSurveys.set([]);
      }
    });
  }

  private loadLatestAnalysis(): void {
    this.analysisService.getAll({
      sortBy: 'recent',
      page: 1,
      limit: 1
    }).subscribe({
      next: (response) => {
        if (response.data && response.data.length > 0) {
          this.latestAnalysis.set(response.data[0]);
        } else {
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
    this.tenantService.reloadBalance().subscribe();  // ✅ AJOUT: Recharger le balance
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
      text: "Clique ici pour t'inscrire :",
      url: this.shareUrl
    };

    if (navigator.share) {
      navigator.share(shareData)
        .catch((error) => console.log("Partage annulé", error));
    } else {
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
