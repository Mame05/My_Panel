// ================================================================
// BADGE UNLOCK CARD COMPONENT - TypeScript
// projects/shared-ui/src/lib/components/badges/badge-unlock-card/badge-unlock-card.component.ts
// ================================================================

import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatRippleModule } from '@angular/material/core';

// Types
export type BadgeRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface BadgeUnlockEvent {
  id: number;
  name: string;
  description: string | null;
  icon: string | null;
  image_url: string | null;
  color: string | null;
  rarity: BadgeRarity;
  xp_required: number;
  earned_at: Date;
}

@Component({
  selector: 'app-badge-unlock-card',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatRippleModule
  ],
  templateUrl: './badge-unlock-card.component.html',
  styleUrls: ['./badge-unlock-card.component.scss']
})
export class BadgeUnlockCardComponent {
  // ===== INPUTS =====

  @Input({ required: true }) badge!: BadgeUnlockEvent;
  @Input() xpAwarded = 0; // XP bonus reçu
  @Input() compact = false; // Mode compact pour feed
  @Input() showActions = true; // Afficher boutons d'action

  // ===== OUTPUTS =====

  @Output() viewBadge = new EventEmitter<BadgeUnlockEvent>();
  @Output() viewAllBadges = new EventEmitter<void>();
  @Output() share = new EventEmitter<BadgeUnlockEvent>();
  @Output() dismiss = new EventEmitter<void>();

  // ===== COMPUTED PROPERTIES =====

  /**
   * Couleur selon rareté
   */
  get rarityColor(): string {
    const colors: Record<BadgeRarity, string> = {
      common: '#9ca3af',
      rare: '#3b82f6',
      epic: '#8b5cf6',
      legendary: '#f59e0b'
    };
    return colors[this.badge.rarity];
  }

  /**
   * Label rareté
   */
  get rarityLabel(): string {
    const labels: Record<BadgeRarity, string> = {
      common: 'Commun',
      rare: 'Rare',
      epic: 'Épique',
      legendary: 'Légendaire'
    };
    return labels[this.badge.rarity];
  }

  /**
   * Message de félicitations selon rareté
   */
  get congratsMessage(): string {
    const messages: Record<BadgeRarity, string> = {
      common: 'Nouveau badge débloqué !',
      rare: 'Badge rare débloqué ! 💎',
      epic: 'Badge épique débloqué ! ⚡',
      legendary: 'Badge légendaire débloqué ! 🌟'
    };
    return messages[this.badge.rarity];
  }

  /**
   * Emoji selon rareté
   */
  get rarityEmoji(): string {
    const emojis: Record<BadgeRarity, string> = {
      common: '🎖️',
      rare: '💎',
      epic: '⚡',
      legendary: '🏆'
    };
    return emojis[this.badge.rarity];
  }

  /**
   * Icône du badge (Material Icons)
   */
  get badgeIcon(): string {
    return this.badge.icon || 'military_tech';
  }

  /**
   * Nombre d'étoiles selon rareté
   */
  get rarityStars(): number {
    const stars: Record<BadgeRarity, number> = {
      common: 1,
      rare: 2,
      epic: 3,
      legendary: 5
    };
    return stars[this.badge.rarity];
  }

  /**
   * Animation durée selon rareté
   */
  get animationDuration(): string {
    const durations: Record<BadgeRarity, string> = {
      common: '0.8s',
      rare: '1s',
      epic: '1.2s',
      legendary: '1.5s'
    };
    return durations[this.badge.rarity];
  }

  // ===== HANDLERS =====

  handleViewBadge() {
    this.viewBadge.emit(this.badge);
  }

  handleViewAllBadges() {
    this.viewAllBadges.emit();
  }

  handleShare() {
    this.share.emit(this.badge);
  }

  handleDismiss() {
    this.dismiss.emit();
  }

  // ===== UTILITIES =====

  /**
   * Formater date
   */
  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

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
   * Générer array pour ngFor des étoiles
   */
  getStarsArray(): number[] {
    return Array(this.rarityStars).fill(0).map((_, i) => i);
  }
}
