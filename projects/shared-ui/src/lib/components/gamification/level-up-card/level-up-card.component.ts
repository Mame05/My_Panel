// ================================================================
// LEVEL UP CARD COMPONENT - TypeScript
// projects/shared-ui/src/lib/components/gamification/level-up-card/level-up-card.component.ts
// ================================================================

import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatRippleModule } from '@angular/material/core';

export interface LevelUpEvent {
  oldLevel: number;
  newLevel: number;
  bonusXp?: number;
  bonusPoints?: number;
  timestamp: Date;
}

@Component({
  selector: 'app-level-up-card',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatRippleModule
  ],
  templateUrl: './level-up-card.component.html',
  styleUrls: ['./level-up-card.component.scss']
})
export class LevelUpCardComponent {
  // ===== INPUTS =====

  @Input({ required: true }) oldLevel!: number;
  @Input({ required: true }) newLevel!: number;
  @Input() bonusXp = 0;
  @Input() bonusPoints = 0;
  @Input() compact = false;
  @Input() showActions = true;

  // ===== OUTPUTS =====

  @Output() viewProfile = new EventEmitter<void>();
  @Output() viewLeaderboard = new EventEmitter<void>();
  @Output() share = new EventEmitter<LevelUpEvent>();
  @Output() dismiss = new EventEmitter<void>();

  // ===== COMPUTED PROPERTIES =====

  /**
   * Nombre de niveaux gagnés
   */
  get levelsGained(): number {
    return this.newLevel - this.oldLevel;
  }

  /**
   * Message de félicitations selon niveau
   */
  get congratsMessage(): string {
    if (this.newLevel >= 50) {
      return 'Niveau Légendaire ! 🏆';
    } else if (this.newLevel >= 30) {
      return 'Niveau Expert ! ⚡';
    } else if (this.newLevel >= 15) {
      return 'Niveau Avancé ! 💎';
    } else if (this.newLevel >= 5) {
      return 'Niveau Intermédiaire ! 🌟';
    }
    return 'Nouveau Niveau ! 🎉';
  }

  /**
   * Couleur selon niveau
   */
  get levelColor(): string {
    if (this.newLevel >= 50) return '#f59e0b'; // Legendary
    if (this.newLevel >= 30) return '#8b5cf6'; // Epic
    if (this.newLevel >= 15) return '#3b82f6'; // Rare
    if (this.newLevel >= 5) return '#10b981'; // Uncommon
    return '#f97316'; // Common/Primary
  }

  /**
   * Emoji selon niveau
   */
  get levelEmoji(): string {
    if (this.newLevel >= 50) return '🏆';
    if (this.newLevel >= 30) return '⚡';
    if (this.newLevel >= 15) return '💎';
    if (this.newLevel >= 5) return '🌟';
    return '🎉';
  }

  /**
   * Badge du niveau (simple ou multiple)
   */
  get levelBadgeType(): 'simple' | 'multiple' {
    return this.levelsGained > 1 ? 'multiple' : 'simple';
  }

  /**
   * Message de bonus
   */
  get bonusMessage(): string {
    const parts: string[] = [];

    if (this.bonusXp > 0) {
      parts.push(`+${this.formatNumber(this.bonusXp)} XP`);
    }

    if (this.bonusPoints > 0) {
      parts.push(`+${this.formatNumber(this.bonusPoints)} points`);
    }

    if (parts.length === 0) {
      return 'Continuez votre progression !';
    }

    return `Bonus reçu : ${parts.join(' et ')}`;
  }

  // ===== HANDLERS =====

  handleViewProfile() {
    this.viewProfile.emit();
  }

  handleViewLeaderboard() {
    this.viewLeaderboard.emit();
  }

  handleShare() {
    this.share.emit({
      oldLevel: this.oldLevel,
      newLevel: this.newLevel,
      bonusXp: this.bonusXp,
      bonusPoints: this.bonusPoints,
      timestamp: new Date()
    });
  }

  handleDismiss() {
    this.dismiss.emit();
  }

  // ===== UTILITIES =====

  /**
   * Formater nombre avec séparateurs
   */
  formatNumber(num: number): string {
    return new Intl.NumberFormat('fr-FR').format(num);
  }

  /**
   * Générer array pour animation des niveaux
   */
  getLevelsArray(): number[] {
    const levels: number[] = [];
    for (let i = this.oldLevel + 1; i <= this.newLevel; i++) {
      levels.push(i);
    }
    return levels;
  }

  /**
   * Obtenir le nombre de rayons d'animation selon le niveau
   */
  getRaysCount(): number {
    if (this.newLevel >= 50) return 12;
    if (this.newLevel >= 30) return 10;
    if (this.newLevel >= 15) return 8;
    return 6;
  }
}
