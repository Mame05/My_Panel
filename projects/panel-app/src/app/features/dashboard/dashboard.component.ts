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
import { forkJoin } from 'rxjs';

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
    MatSnackBarModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  private router = inject(Router);
  private dashboardService = inject(DashboardService);
  private authService = inject(AuthService);
  private snackBar = inject(MatSnackBar);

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

  // Getter currentUser (viens de ton AuthService)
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

  ngOnInit(): void {
    this.loadAll();
  }

  private loadAll(): void {
    this.loading.set(true);

    // 1) on garde le cache des KPIs via getDashboardStats()
    // 2) on tire le reste en parallèle
    forkJoin({
      stats: this.dashboardService.getDashboardStats(),
      overview: this.dashboardService.getOverview(),
      lists: this.dashboardService.getSurveyLists(),
      bannerProfile: this.dashboardService.getBannerProfile(),
      bannerInfo: this.dashboardService.getBannerInfo(),
      profiling: this.dashboardService.getProfilingCheck(),
      publicInfo: this.dashboardService.getPublicInformation(),
      recentActivity: this.dashboardService.getRecentActivity(),
      pointsHistory: this.dashboardService.getPointsHistory()
    }).subscribe({
      next: (res) => {
        if (res.stats) this.stats.set(res.stats);
        this.overview.set(res.overview);
        this.lists.set(res.lists);
        this.bannerProfile.set(res.bannerProfile);
        this.bannerInfo.set(res.bannerInfo);
        this.profiling.set(res.profiling);
        this.publicInfo.set(res.publicInfo);
        this.recentActivity.set(res.recentActivity as any[]);
        this.pointsHistory.set(res.pointsHistory);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement dashboard:', err);
        this.loading.set(false);
        this.snackBar.open('Erreur lors du chargement du tableau de bord', 'Fermer', { duration: 3000 });
      }
    });
  }

  refresh(): void {
    // force refresh /stats et recharge tout
    this.dashboardService.refreshDashboard();
    this.loadAll();
  }

  // Actions
  copyReferralCode(): void {
    const code = this.stats()?.referral.code;
    if (!code) return;
    navigator.clipboard.writeText(code);
    this.snackBar.open('Code copié !', 'OK', { duration: 2000 });
  }

  startSurvey(surveyId: number): void {
    this.router.navigate(['/surveys', surveyId, 'take']);
  }

  accept(userSurveyId: number) {
    this.dashboardService.acceptSurvey(userSurveyId).subscribe({
      next: () => {
        this.snackBar.open('Sondage accepté', 'OK', { duration: 2000 });
        this.refresh();
      },
      error: () => this.snackBar.open('Échec de l’acceptation', 'Fermer', { duration: 3000 })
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
    this.router.navigate(['/payments', 'request']);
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

  formatNumber(num: number): string {
    return new Intl.NumberFormat('fr-FR').format(num);
  }

  trackById = (_: number, item: any) => item?.id ?? item;
}
