// ================================================================
// BADGE DETAIL DIALOG COMPONENT - TypeScript
// projects/shared-ui/src/lib/components/badges/badge-detail-dialog/badge-detail-dialog.component.ts
// ================================================================

import { Component, Inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import {BadgeCardComponent, BadgeProgressBarComponent} from 'shared-ui';


// Types (importés depuis shared-models normalement)
export type BadgeRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface Badge {
  id: number;
  name: string;
  description: string | null;
  icon: string | null;
  image_url: string | null;
  color: string | null;
  xp_required: number;
  criteria: any;
  rarity: BadgeRarity;
  is_active: boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

export interface UserBadge {
  id: number;
  user_id: number;
  badge_id: number;
  earned_at: Date;
  progress_data: any;
  is_visible: boolean;
  badge?: Badge;
}

export interface BadgeDetailDialogData {
  badge: Badge;
  userBadge?: UserBadge;
  progress?: number;
  userXp?: number;
}

@Component({
  selector: 'app-badge-detail-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    BadgeProgressBarComponent
  ],
  templateUrl: './badge-detail.component.html',
  styleUrls: ['./badge-detail.component.scss']
})
export class BadgeDetailComponent {
  // ===== DATA =====
  badge = signal<Badge>(this.data.badge);
  userBadge = signal<UserBadge | undefined>(this.data.userBadge);
  progress = signal<number>(this.data.progress || 0);
  userXp = signal<number>(this.data.userXp || 0);

  // ===== COMPUTED =====

  /**
   * Badge débloqué ?
   */
  isUnlocked = computed(() => !!this.userBadge());

  /**
   * Badge verrouillé ?
   */
  isLocked = computed(() => !this.userBadge() && this.progress() < 5);

  /**
   * Badge en cours ?
   */
  isInProgress = computed(() => !this.userBadge() && this.progress() >= 5);

  /**
   * Rareté du badge
   */
  rarity = computed(() => this.badge().rarity);

  /**
   * Couleur selon rareté
   */
  rarityColor = computed(() => {
    const colors: Record<BadgeRarity, string> = {
      common: '#9ca3af',
      rare: '#3b82f6',
      epic: '#8b5cf6',
      legendary: '#f59e0b'
    };
    return colors[this.rarity()];
  });

  /**
   * Label rareté
   */
  rarityLabel = computed(() => {
    const labels: Record<BadgeRarity, string> = {
      common: 'Commun',
      rare: 'Rare',
      epic: 'Épique',
      legendary: 'Légendaire'
    };
    return labels[this.rarity()];
  });

  /**
   * Icône rareté
   */
  rarityIcon = computed(() => {
    const icons: Record<BadgeRarity, string> = {
      common: '⭐',
      rare: '💎',
      epic: '👑',
      legendary: '🏆'
    };
    return icons[this.rarity()];
  });

  /**
   * XP restant pour débloquer
   */
  xpRemaining = computed(() => {
    if (this.isUnlocked()) return 0;
    const required = this.badge().xp_required;
    const current = this.userXp();
    return Math.max(required - current, 0);
  });

  /**
   * Tips pour débloquer (selon progression)
   */
  unlockTips = computed(() => {
    const progress = this.progress();
    const xpRemaining = this.xpRemaining();

    if (this.isUnlocked()) {
      return [
        {
          icon: 'celebration',
          text: 'Badge débloqué avec succès !',
          color: 'success'
        },
        {
          icon: 'share',
          text: 'Partagez votre accomplissement avec vos amis',
          color: 'primary'
        }
      ];
    }

    if (progress >= 75) {
      return [
        {
          icon: 'trending_up',
          text: `Plus que ${this.formatXp(xpRemaining)} XP pour débloquer !`,
          color: 'success'
        },
        {
          icon: 'assignment_turned_in',
          text: 'Complétez 1-2 sondages pour l\'obtenir',
          color: 'primary'
        }
      ];
    }

    if (progress >= 50) {
      return [
        {
          icon: 'emoji_events',
          text: `Il vous reste ${this.formatXp(xpRemaining)} XP`,
          color: 'warning'
        },
        {
          icon: 'poll',
          text: 'Participez à plus de sondages pour progresser',
          color: 'primary'
        },
        {
          icon: 'login',
          text: 'Connectez-vous tous les jours pour gagner des bonus',
          color: 'info'
        }
      ];
    }

    if (progress >= 25) {
      return [
        {
          icon: 'flag',
          text: `Objectif : ${this.formatXp(this.badge().xp_required)} XP`,
          color: 'warning'
        },
        {
          icon: 'assignment',
          text: 'Complétez 5-10 sondages pour débloquer',
          color: 'primary'
        },
        {
          icon: 'people',
          text: 'Invitez des amis pour gagner des bonus XP',
          color: 'info'
        }
      ];
    }

    // Progress < 25%
    return [
      {
        icon: 'rocket_launch',
        text: `Gagnez ${this.formatXp(xpRemaining)} XP pour débloquer`,
        color: 'error'
      },
      {
        icon: 'assignment',
        text: 'Participez à des sondages pour gagner de l\'XP',
        color: 'primary'
      },
      {
        icon: 'stars',
        text: 'Chaque action compte vers votre objectif !',
        color: 'info'
      }
    ];
  });

  /**
   * Date de déblocage formatée
   */
  earnedDate = computed(() => {
    const userBadge = this.userBadge();
    if (!userBadge?.earned_at) return null;

    const date = new Date(userBadge.earned_at);
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(date);
  });

  constructor(
    public dialogRef: MatDialogRef<BadgeDetailComponent>,
    @Inject(MAT_DIALOG_DATA) public data: BadgeDetailDialogData
  ) {}

  // ===== ACTIONS =====

  /**
   * Fermer le dialog
   */
  close() {
    this.dialogRef.close();
  }

  /**
   * Partager le badge
   */
  share() {
    this.dialogRef.close({
      action: 'share',
      badge: this.badge()
    });
  }

  /**
   * Voir tous les badges
   */
  viewAllBadges() {
    this.dialogRef.close({
      action: 'viewAll'
    });
  }

  // ===== UTILITIES =====

  /**
   * Formater XP
   */
  formatXp(xp: number): string {
    if (xp >= 1000) {
      return `${(xp / 1000).toFixed(1)}k`;
    }
    return xp.toString();
  }

  /**
   * Formater pourcentage
   */
  formatPercentage(value: number): string {
    return `${Math.round(value)}%`;
  }
}
