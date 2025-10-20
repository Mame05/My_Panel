// ================================================================
// STREAK CARD COMPONENT - TypeScript
// projects/shared-ui/src/lib/components/gamification/streak-card/streak-card.component.ts
// ================================================================

import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatRippleModule } from '@angular/material/core';

export type StreakMilestone = 3 | 7 | 14 | 30 | 60 | 90 | 180 | 365;

export interface StreakEvent {
  currentStreak: number;
  milestone?: StreakMilestone;
  bonusXp: number;
  bonusPoints?: number;
  timestamp: Date;
}

@Component({
  selector: 'app-streak-card',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatRippleModule
  ],
  templateUrl: './streak-card.component.html',
  styleUrls: ['./streak-card.component.scss']
})
export class StreakCardComponent {
  // ===== INPUTS =====

  @Input({ required: true }) currentStreak!: number;
  @Input() isMilestone = false; // Est-ce un milestone spécial ?
  @Input() bonusXp = 0;
  @Input() bonusPoints = 0;
  @Input() compact = false;
  @Input() showActions = true;

  // ===== OUTPUTS =====

  @Output() viewProfile = new EventEmitter<void>();
  @Output() share = new EventEmitter<StreakEvent>();
  @Output() dismiss = new EventEmitter<void>();

  // ===== COMPUTED PROPERTIES =====

  /**
   * Est-ce un milestone majeur ? (7, 30, 90, 365 jours)
   */
  get isMajorMilestone(): boolean {
    return [7, 30, 90, 365].includes(this.currentStreak);
  }

  /**
   * Message de félicitations selon le streak
   */
  get congratsMessage(): string {
    if (this.currentStreak >= 365) {
      return 'Streak d\'un an ! 🏆';
    } else if (this.currentStreak >= 180) {
      return 'Streak incroyable ! 🌟';
    } else if (this.currentStreak >= 90) {
      return 'Streak légendaire ! ⚡';
    } else if (this.currentStreak >= 30) {
      return 'Streak d\'un mois ! 💎';
    } else if (this.currentStreak >= 7) {
      return 'Streak d\'une semaine ! 🔥';
    } else if (this.currentStreak >= 3) {
      return 'Super streak ! 🚀';
    }
    return 'Nouveau streak ! 🎉';
  }

  /**
   * Couleur selon le streak
   */
  get streakColor(): string {
    if (this.currentStreak >= 365) return '#f59e0b'; // Gold
    if (this.currentStreak >= 90) return '#8b5cf6'; // Purple
    if (this.currentStreak >= 30) return '#3b82f6'; // Blue
    if (this.currentStreak >= 7) return '#ef4444'; // Red (fire)
    return '#f97316'; // Orange
  }

  /**
   * Icône de flamme selon niveau
   */
  get flameIcon(): string {
    return 'local_fire_department';
  }

  /**
   * Message de motivation
   */
  get motivationMessage(): string {
    if (this.currentStreak >= 365) {
      return 'Un an de connexion quotidienne ! Vous êtes une légende absolue ! 👑';
    } else if (this.currentStreak >= 90) {
      return 'Plus de 3 mois de suite ! Vous êtes imparable ! 💪';
    } else if (this.currentStreak >= 30) {
      return 'Un mois complet ! Continuez comme ça ! 🌟';
    } else if (this.currentStreak >= 7) {
      return 'Une semaine entière ! Vous êtes sur la bonne voie ! 🔥';
    } else if (this.currentStreak >= 3) {
      return 'C\'est parti pour une belle série ! 🚀';
    }
    return 'Continuez à vous connecter chaque jour ! 💫';
  }

  /**
   * Prochain milestone
   */
  get nextMilestone(): number {
    const milestones = [3, 7, 14, 30, 60, 90, 180, 365];
    return milestones.find(m => m > this.currentStreak) || 365;
  }

  /**
   * Jours jusqu'au prochain milestone
   */
  get daysToNextMilestone(): number {
    return this.nextMilestone - this.currentStreak;
  }

  /**
   * Progression vers prochain milestone (0-100)
   */
  get progressToNextMilestone(): number {
    const milestones = [0, 3, 7, 14, 30, 60, 90, 180, 365];
    const currentIndex = milestones.findIndex(m => m > this.currentStreak);

    if (currentIndex === 0) {
      // Avant le premier milestone (0-3 jours)
      return (this.currentStreak / 3) * 100;
    }

    const previousMilestone = milestones[currentIndex - 1];
    const nextMilestone = milestones[currentIndex];
    const range = nextMilestone - previousMilestone;
    const progress = this.currentStreak - previousMilestone;

    return Math.min((progress / range) * 100, 100);
  }

  // ===== HANDLERS =====

  handleViewProfile() {
    this.viewProfile.emit();
  }

  handleShare() {
    this.share.emit({
      currentStreak: this.currentStreak,
      milestone: this.isMajorMilestone ? (this.currentStreak as StreakMilestone) : undefined,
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
   * Obtenir le nombre de flammes à afficher
   */
  getFlamesCount(): number {
    if (this.currentStreak >= 365) return 5;
    if (this.currentStreak >= 90) return 4;
    if (this.currentStreak >= 30) return 3;
    if (this.currentStreak >= 7) return 2;
    return 1;
  }

  /**
   * Générer array pour les flammes
   */
  getFlamesArray(): number[] {
    return Array(this.getFlamesCount()).fill(0).map((_, i) => i);
  }
}
