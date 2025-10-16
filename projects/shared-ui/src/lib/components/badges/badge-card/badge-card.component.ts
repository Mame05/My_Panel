// ================================================================
// BADGE CARD COMPONENT - TypeScript (TYPES CORRIGÉS)
// projects/shared-ui/src/lib/components/badges/badge-card/badge-card.component.ts
// ================================================================

import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatRippleModule } from '@angular/material/core';
import { MatTooltipModule } from '@angular/material/tooltip';

// ✅ CORRECTION : Importer Badge et UserBadge depuis shared-models
import { Badge, BadgeRarity, UserBadge } from '../../../../../../shared-models/src/lib/rewards/badge.model';

export type BadgeCardSize = 'small' | 'medium' | 'large';
export type BadgeCardState = 'locked' | 'unlocked' | 'in-progress';

// ✅ Ré-exporter les types pour compatibilité
export { Badge, UserBadge, BadgeRarity };

@Component({
  selector: 'app-badge-card',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatRippleModule,
    MatTooltipModule
  ],
  templateUrl: './badge-card.component.html',
  styleUrls: ['./badge-card.component.scss']
})
export class BadgeCardComponent {
  // ===== INPUTS =====

  @Input({ required: true }) badge!: Badge;
  @Input() userBadge?: UserBadge; // Si badge débloqué
  @Input() size: BadgeCardSize = 'medium';
  @Input() progress?: number; // Progression 0-100 (pour badges en cours)
  @Input() clickable = true;
  @Input() showProgress = true;
  @Input() showRarity = true;
  @Input() showXpRequired = true;
  @Input() compact = false; // Mode compact (moins d'infos)

  // ===== OUTPUTS =====

  @Output() badgeClick = new EventEmitter<Badge>();
  @Output() shareClick = new EventEmitter<Badge>();

  // ===== COMPUTED PROPERTIES =====

  /**
   * État du badge
   */
  get state(): BadgeCardState {
    if (this.userBadge) return 'unlocked';
    if (this.progress !== undefined && this.progress > 0) return 'in-progress';
    return 'locked';
  }

  /**
   * Badge débloqué ?
   */
  get isUnlocked(): boolean {
    return this.state === 'unlocked';
  }

  /**
   * Badge verrouillé ?
   */
  get isLocked(): boolean {
    return this.state === 'locked';
  }

  /**
   * Badge en cours ?
   */
  get isInProgress(): boolean {
    return this.state === 'in-progress';
  }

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
   * Icône du badge (Material Icons)
   */
  get badgeIcon(): string {
    return this.badge.icon || 'military_tech';
  }

  /**
   * Classe CSS pour la taille
   */
  get sizeClass(): string {
    return `badge-card-${this.size}`;
  }

  /**
   * Classe CSS pour l'état
   */
  get stateClass(): string {
    return `badge-card-${this.state}`;
  }

  /**
   * Classe CSS pour la rareté
   */
  get rarityClass(): string {
    return `badge-rarity-${this.badge.rarity}`;
  }

  /**
   * Tooltip description
   */
  get tooltipText(): string {
    if (this.isUnlocked) {
      const date = this.userBadge?.earned_at
        ? new Date(this.userBadge.earned_at).toLocaleDateString('fr-FR')
        : '';
      return `Débloqué le ${date}`;
    }

    if (this.badge.description) {
      return this.badge.description;
    }

    return `${this.badge.name} - ${this.rarityLabel}`;
  }

  /**
   * Message de progression
   */
  get progressMessage(): string {
    if (!this.progress) return '';

    if (this.progress >= 90) {
      return '🎉 Presque débloqué !';
    } else if (this.progress >= 50) {
      return '💪 En bonne voie !';
    } else if (this.progress > 0) {
      return '🚀 Continuez comme ça !';
    }

    return '';
  }

  // ===== HANDLERS =====

  /**
   * Click sur la card
   */
  handleClick(event: Event) {
    if (this.clickable) {
      event.stopPropagation();
      this.badgeClick.emit(this.badge);
    }
  }

  /**
   * Partage du badge (si débloqué)
   */
  handleShare(event: Event) {
    event.stopPropagation();

    if (this.isUnlocked) {
      this.shareClick.emit(this.badge);
    }
  }

  // ===== UTILITIES =====

  /**
   * Formater date
   */
  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  /**
   * Formater XP
   */
  formatXp(xp: number): string {
    if (xp >= 1000) {
      return `${(xp / 1000).toFixed(1)}k XP`;
    }
    return `${xp} XP`;
  }

  /**
   * Nombre d'étoiles selon rareté
   */
  getRarityStars(): number {
    const stars: Record<BadgeRarity, number> = {
      common: 1,
      rare: 2,
      epic: 3,
      legendary: 5
    };
    return stars[this.badge.rarity];
  }
}
