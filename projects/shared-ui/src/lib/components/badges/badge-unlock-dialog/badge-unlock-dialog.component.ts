// ================================================================
// BADGE UNLOCK DIALOG COMPONENT - TypeScript
// projects/shared-ui/src/lib/components/badges/badge-unlock-dialog/badge-unlock-dialog.component.ts
// ================================================================

import { Component, Inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { BadgeCardComponent } from '../badge-card/badge-card.component';
import { Badge, BadgeRarity, UserBadge } from '../../../../../../shared-models/src/lib/rewards/badge.model';

export interface BadgeUnlockDialogData {
  badge: Badge;
  userBadge: UserBadge;
  xpEarned?: number;           // XP gagné pour ce badge
  isLevelUp?: boolean;         // Si déblocage = level up
  newLevel?: number;           // Nouveau niveau si level up
}

@Component({
  selector: 'app-badge-unlock-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    BadgeCardComponent
  ],
  templateUrl: './badge-unlock-dialog.component.html',
  styleUrls: ['./badge-unlock-dialog.component.scss']
})
export class BadgeUnlockDialogComponent implements OnInit {
  // ===== SIGNALS =====
  showContent = signal(false);
  showConfetti = signal(true);
  animationPhase = signal<'entrance' | 'idle' | 'exit'>('entrance');

  // ===== COMPUTED =====
  get badge(): Badge {
    return this.data.badge;
  }

  get userBadge(): UserBadge {
    return this.data.userBadge;
  }

  get xpEarned(): number {
    return this.data.xpEarned || this.badge.xp_required;
  }

  get isLevelUp(): boolean {
    return this.data.isLevelUp || false;
  }

  get newLevel(): number | undefined {
    return this.data.newLevel;
  }

  get rarityLabel(): string {
    const labels: Record<BadgeRarity, string> = {
      common: 'Commun',
      rare: 'Rare',
      epic: 'Épique',
      legendary: 'Légendaire'
    };
    return labels[this.badge.rarity];
  }

  get rarityEmoji(): string {
    const emojis: Record<BadgeRarity, string> = {
      common: '⭐',
      rare: '💎',
      epic: '👑',
      legendary: '🏆'
    };
    return emojis[this.badge.rarity];
  }

  get celebrationMessage(): string {
    const messages: Record<BadgeRarity, string[]> = {
      common: [
        'Bien joué !',
        'Excellent travail !',
        'Continue comme ça !'
      ],
      rare: [
        'Impressionnant !',
        'Superbe performance !',
        'Tu es sur la bonne voie !'
      ],
      epic: [
        'Extraordinaire !',
        'Performance légendaire !',
        'Tu es incroyable !'
      ],
      legendary: [
        'LÉGENDAIRE ! 🔥',
        'EXCEPTIONNEL ! ✨',
        'PHÉNOMÉNAL ! 🌟'
      ]
    };

    const rarityMessages = messages[this.badge.rarity];
    return rarityMessages[Math.floor(Math.random() * rarityMessages.length)];
  }

  // ===== CONSTRUCTOR =====
  constructor(
    public dialogRef: MatDialogRef<BadgeUnlockDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: BadgeUnlockDialogData
  ) {}

  // ===== LIFECYCLE =====
  ngOnInit() {
    // Animation d'entrée progressive
    setTimeout(() => {
      this.showContent.set(true);
    }, 200);

    // Arrêter les confettis après 3 secondes
    setTimeout(() => {
      this.showConfetti.set(false);
    }, 3000);

    // Phase idle après l'animation d'entrée
    setTimeout(() => {
      this.animationPhase.set('idle');
    }, 1000);
  }

  // ===== ACTIONS =====

  /**
   * Fermer le dialog
   */
  close() {
    this.animationPhase.set('exit');
    setTimeout(() => {
      this.dialogRef.close();
    }, 300);
  }

  /**
   * Partager le badge
   */
  share() {
    this.dialogRef.close({ action: 'share', badge: this.badge });
  }

  /**
   * Voir tous les badges
   */
  viewAllBadges() {
    this.dialogRef.close({ action: 'viewAll' });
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
   * Générer un confetti aléatoire
   */
  generateConfetti(): number[] {
    return Array.from({ length: 50 }, (_, i) => i);
  }
}
