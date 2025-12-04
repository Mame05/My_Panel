// ================================================================
// LEADERBOARD COMPONENT - TYPESCRIPT
// projects/admin-app/src/app/features/rewards/components/leaderboard/leaderboard.component.ts
// ================================================================

import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { RewardsAdminService, LeaderboardEntry } from '../../services/rewards-admin.service';
import { FormsModule } from '@angular/forms';

type LeaderboardType = 'xp' | 'level' | 'badges';

interface LeaderboardStats {
  totalUsers: number;
  avgXp: number;
  topXp: number;
  topLevel: number;
}

@Component({
  selector: 'app-leaderboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatTooltipModule,
    MatSelectModule,
    MatFormFieldModule
  ],
  templateUrl: './leaderboard.component.html',
  styleUrls: ['./leaderboard.component.scss']
})
export class LeaderboardComponent implements OnInit {
  loading = signal(false);
  leaderboardData = signal<LeaderboardEntry[]>([]);
  selectedType = signal<LeaderboardType>('xp');
  selectedLimit = signal(50);

  // Options
  typeOptions: Array<{ value: LeaderboardType; label: string; icon: string; color: string }> = [
    { value: 'xp', label: 'Par XP', icon: 'star', color: '#f59e0b' },
    { value: 'level', label: 'Par Niveau', icon: 'trending_up', color: '#3b82f6' },
    { value: 'badges', label: 'Par Badges', icon: 'emoji_events', color: '#8b5cf6' }
  ];

  limitOptions = [10, 20, 50, 100];

  // Computed values
  podium = computed(() => {
    const data = this.leaderboardData();
    return {
      first: data[0] || null,
      second: data[1] || null,
      third: data[2] || null
    };
  });

  restOfLeaderboard = computed(() => {
    return this.leaderboardData().slice(3);
  });

  stats = computed((): LeaderboardStats => {
    const data = this.leaderboardData();
    if (data.length === 0) {
      return { totalUsers: 0, avgXp: 0, topXp: 0, topLevel: 0 };
    }

    const totalXp = data.reduce((sum, entry) => sum + (entry.xp || 0), 0);
    const avgXp = Math.round(totalXp / data.length);
    const topXp = data[0]?.xp || 0;
    const topLevel = Math.max(...data.map(e => e.user.level));

    return {
      totalUsers: data.length,
      avgXp,
      topXp,
      topLevel
    };
  });

  constructor(private rewardsService: RewardsAdminService) {}

  ngOnInit(): void {
    this.loadLeaderboard();
  }

  /**
   * 📊 Charger le classement
   */
  loadLeaderboard(): void {
    this.loading.set(true);

    this.rewardsService.getLeaderboard(
      this.selectedType(),
      this.selectedLimit()
    ).subscribe({
      next: (data) => {
        this.leaderboardData.set(data);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Erreur chargement leaderboard:', error);
        this.loading.set(false);
      }
    });
  }

  /**
   * 🔄 Changer le type de classement
   */
  onTypeChange(type: LeaderboardType): void {
    this.selectedType.set(type);
    this.loadLeaderboard();
  }

  /**
   * 🔄 Changer la limite
   */
  onLimitChange(): void {
    this.loadLeaderboard();
  }

  /**
   * 🔄 Rafraîchir
   */
  refresh(): void {
    this.loadLeaderboard();
  }

  /**
   * 🏅 Obtenir la classe CSS pour le rang
   */
  getRankClass(rank: number): string {
    if (rank === 1) return 'rank-gold';
    if (rank === 2) return 'rank-silver';
    if (rank === 3) return 'rank-bronze';
    return '';
  }

  /**
   * 🎨 Obtenir l'icône pour le rang
   */
  getRankIcon(rank: number): string {
    if (rank === 1) return 'workspace_premium';
    if (rank === 2) return 'military_tech';
    if (rank === 3) return 'stars';
    return 'person';
  }

  /**
   * 📊 Obtenir la couleur pour le type sélectionné
   */
  getSelectedTypeColor(): string {
    const option = this.typeOptions.find(opt => opt.value === this.selectedType());
    return option?.color || '#3b82f6';
  }

  /**
   * 🎯 Formater les nombres
   */
  formatNumber(num: number): string {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toString();
  }

  /**
   * 📈 Calculer le pourcentage de progression vers le top 1
   */
  getProgressToTop(entry: LeaderboardEntry): number {
    const topXp = this.leaderboardData()[0]?.xp || 1;
    return Math.round(((entry.xp || 0) / topXp) * 100);
  }

  /**
   * 🎨 Obtenir la couleur du badge de niveau
   */
  getLevelColor(level: number): string {
    if (level >= 50) return '#8b5cf6'; // Violet
    if (level >= 30) return '#f59e0b'; // Orange
    if (level >= 10) return '#3b82f6'; // Bleu
    return '#10b981'; // Vert
  }

  /**
   * 📤 Exporter le leaderboard
   */
  exportLeaderboard(): void {
    const data = this.leaderboardData().map(entry => ({
      rank: entry.rank,
      name: entry.user.name,
      level: entry.user.level,
      xp: entry.xp,
      badges: entry.badgeCount || 0
    }));

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leaderboard-${this.selectedType()}-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  /**
   * 🔄 TrackBy pour le classement
   */
  trackByRank(index: number, entry: LeaderboardEntry): number {
    return entry.rank;
  }


  /**
   * 🔤 Récupère les initiales du nom
   */
  getInitials(name: string): string {
    if (!name) return '?';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }

  /**
   * 🎨 Génère un gradient pour l'avatar
   */
  getAvatarGradient(userId: number): string {
    const colors = [
      ['#f97316', '#fb923c'],
      ['#3b82f6', '#60a5fa'],
      ['#10b981', '#34d399'],
      ['#8b5cf6', '#a78bfa'],
      ['#ec4899', '#f472b6'],
      ['#f59e0b', '#fbbf24']
    ];
    const pair = colors[userId % colors.length];
    return `linear-gradient(135deg, ${pair[0]} 0%, ${pair[1]} 100%)`;
  }

  /**
   * 🎨 Génère un gradient pour le niveau
   */
  getLevelGradient(level: number): string {
    if (level >= 20) return 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)';
    if (level >= 10) return 'linear-gradient(135deg, #8b5cf6 0%, #a78bfa 100%)';
    if (level >= 5) return 'linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)';
    return 'linear-gradient(135deg, #10b981 0%, #34d399 100%)';
  }

}
