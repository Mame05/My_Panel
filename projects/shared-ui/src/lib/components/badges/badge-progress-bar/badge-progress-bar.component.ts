// ================================================================
// BADGE PROGRESS BAR COMPONENT - TypeScript
// projects/shared-ui/src/lib/components/badges/badge-progress-bar/badge-progress-bar.component.ts
// ================================================================

import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

export type ProgressBarSize = 'small' | 'medium' | 'large';
export type ProgressBarVariant = 'default' | 'success' | 'warning' | 'danger';

@Component({
  selector: 'app-badge-progress-bar',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatTooltipModule
  ],
  templateUrl: './badge-progress-bar.component.html',
  styleUrls: ['./badge-progress-bar.component.scss']
})
export class BadgeProgressBarComponent implements OnInit {
  // ===== INPUTS =====

  @Input() current = 0;              // Valeur actuelle
  @Input() target = 100;             // Valeur cible
  @Input() label?: string;           // Label optionnel
  @Input() unit?: string;            // Unité (ex: "sondages", "points")
  @Input() size: ProgressBarSize = 'medium';
  @Input() variant: ProgressBarVariant = 'default';
  @Input() showPercentage = true;    // Afficher le %
  @Input() showNumbers = true;       // Afficher current/target
  @Input() showIcon = true;          // Afficher icône
  @Input() animated = true;          // Animations
  @Input() striped = false;          // Rayures animées
  @Input() color?: string;           // Couleur custom

  // ===== SIGNALS =====

  animatedProgress = signal(0);      // Pour animation progressive

  // ===== LIFECYCLE =====

  ngOnInit() {
    if (this.animated) {
      this.animateProgress();
    } else {
      this.animatedProgress.set(this.percentage);
    }
  }

  // ===== COMPUTED PROPERTIES =====

  /**
   * Pourcentage de progression (0-100)
   */
  get percentage(): number {
    if (this.target === 0) return 0;
    const percent = (this.current / this.target) * 100;
    return Math.min(Math.max(percent, 0), 100);
  }

  /**
   * Progression arrondie
   */
  get roundedPercentage(): number {
    return Math.round(this.percentage);
  }

  /**
   * Est-ce que l'objectif est atteint ?
   */
  get isComplete(): boolean {
    return this.current >= this.target;
  }

  /**
   * Reste à faire
   */
  get remaining(): number {
    return Math.max(this.target - this.current, 0);
  }

  /**
   * Variant automatique selon progression
   */
  get autoVariant(): ProgressBarVariant {
    if (this.variant !== 'default') {
      return this.variant;
    }

    if (this.isComplete) return 'success';
    if (this.percentage >= 75) return 'warning';
    return 'default';
  }

  /**
   * Couleur de la barre
   */
  get barColor(): string {
    if (this.color) return this.color;

    const colors: Record<ProgressBarVariant, string> = {
      default: '#f97316',   // Orange Afrik
      success: '#10b981',   // Vert
      warning: '#fbbf24',   // Jaune
      danger: '#ef4444'     // Rouge
    };

    return colors[this.autoVariant];
  }

  /**
   * Icône selon variant
   */
  get iconName(): string {
    const icons: Record<ProgressBarVariant, string> = {
      default: 'rocket_launch',
      success: 'check_circle',
      warning: 'bolt',
      danger: 'warning'
    };

    return icons[this.autoVariant];
  }

  /**
   * Message selon progression
   */
  get progressMessage(): string {
    if (this.isComplete) {
      return '🎉 Objectif atteint !';
    }

    if (this.percentage >= 90) {
      return '🔥 Plus qu\'un effort !';
    }

    if (this.percentage >= 75) {
      return '💪 Presque là !';
    }

    if (this.percentage >= 50) {
      return '✨ À mi-chemin !';
    }

    if (this.percentage >= 25) {
      return '🚀 Bon départ !';
    }

    return '🎯 En route !';
  }

  /**
   * Classe CSS pour la taille
   */
  get sizeClass(): string {
    return `progress-bar-${this.size}`;
  }

  /**
   * Classe CSS pour le variant
   */
  get variantClass(): string {
    return `progress-bar-${this.autoVariant}`;
  }

  /**
   * Tooltip text
   */
  get tooltipText(): string {
    if (this.isComplete) {
      return 'Objectif atteint ! 🎉';
    }

    const parts: string[] = [];

    if (this.label) {
      parts.push(this.label);
    }

    parts.push(`${this.current}/${this.target}`);

    if (this.unit) {
      parts.push(this.unit);
    }

    parts.push(`(${this.roundedPercentage}%)`);

    if (this.remaining > 0) {
      parts.push(`- Encore ${this.remaining} ${this.unit || ''} !`);
    }

    return parts.join(' ');
  }

  // ===== METHODS =====

  /**
   * Animer la progression de 0 à la valeur actuelle
   */
  private animateProgress() {
    const duration = 1000; // 1 seconde
    const steps = 60;
    const increment = this.percentage / steps;
    const stepDuration = duration / steps;

    let currentStep = 0;

    const interval = setInterval(() => {
      currentStep++;
      const progress = Math.min(currentStep * increment, this.percentage);
      this.animatedProgress.set(progress);

      if (currentStep >= steps || progress >= this.percentage) {
        clearInterval(interval);
        this.animatedProgress.set(this.percentage);
      }
    }, stepDuration);
  }

  /**
   * Formater les nombres
   */
  formatNumber(num: number): string {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}k`;
    }
    return num.toString();
  }
}
