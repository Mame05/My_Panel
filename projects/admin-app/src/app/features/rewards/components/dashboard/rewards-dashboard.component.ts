// ================================================================
// REWARDS DASHBOARD - TYPESCRIPT
// projects/admin-app/src/app/features/rewards/components/dashboard/rewards-dashboard.component.ts
// ================================================================

import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';

import {
  RewardsAdminService,
  SystemStats,
  BadgeSystemStats
} from '../../services/rewards-admin.service';

@Component({
  selector: 'app-rewards-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatTooltipModule
  ],
  templateUrl: './rewards-dashboard.component.html',
  styleUrls: ['./rewards-dashboard.component.scss']
})
export class RewardsDashboardComponent implements OnInit {
  private router = inject(Router);
  private rewardsService = inject(RewardsAdminService);

  // State
  loading = signal(true);
  systemStats = signal<SystemStats | null>(null);
  badgeStats = signal<BadgeSystemStats | null>(null);

  ngOnInit(): void {
    this.loadStats();
  }

  private loadStats(): void {
    this.loading.set(true);

    Promise.all([
      this.rewardsService.getSystemStats().toPromise(),
      this.rewardsService.getBadgeSystemStats().toPromise()
    ]).then(([system, badges]) => {
      this.systemStats.set(system!);
      this.badgeStats.set(badges!);
      this.loading.set(false);
    }).catch(error => {
      console.error('Error loading stats:', error);
      this.loading.set(false);
    });
  }

  refresh(): void {
    this.loadStats();
  }

  navigateTo(path: string): void {
    this.router.navigate([`/rewards/${path}`]);
  }

  formatNumber(num: number): string {
    return new Intl.NumberFormat('fr-FR').format(num);
  }

  getRarityColor(rarity: string): string {
    return this.rewardsService.getRarityColor(rarity);
  }

  getRarityLabel(rarity: string): string {
    return this.rewardsService.getRarityLabel(rarity);
  }
}
