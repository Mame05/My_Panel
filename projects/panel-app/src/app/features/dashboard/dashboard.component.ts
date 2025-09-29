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
import {DashboardService, DashboardStats} from '@services/dashboard/dashboard.service';
import {AuthService} from '@services/auth/auth.service';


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

  // Signals pour la réactivité
  loading = signal(true);
  stats = signal<DashboardStats | null>(null);

  // FIX: Correction pour currentUser - sans parenthèses car c'est un getter
  currentUser = computed(() => this.authService.currentUser);

  // Computed values
  xpProgress = computed(() => {
    const s = this.stats();
    if (!s) return 0;
    return (s.gamification.xp / s.gamification.nextLevelXp) * 100;
  });

  profileProgress = computed(() => this.stats()?.profile.completionRate || 0);

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading.set(true);

    this.dashboardService.getDashboardStats().subscribe({
      next: (data) => {
        if (data) {  // Vérification que data n'est pas null
          this.stats.set(data);
        }
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Erreur chargement dashboard:', error);
        this.loading.set(false);
        this.snackBar.open('Erreur lors du chargement', 'Fermer', { duration: 3000 });
      }
    });
  }

  refresh(): void {
    this.loadDashboard();
  }

  copyReferralCode(): void {
    const code = this.stats()?.referral.code;
    if (code) {
      navigator.clipboard.writeText(code);
      this.snackBar.open('Code copié !', 'OK', { duration: 2000 });
    }
  }

  startSurvey(surveyId: number): void {
    this.router.navigate(['/surveys', surveyId, 'take']);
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
}
