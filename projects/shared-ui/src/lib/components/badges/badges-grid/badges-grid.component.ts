// ================================================================
// BADGES GRID COMPONENT - TypeScript
// projects/shared-ui/src/lib/components/badges/badges-grid/badges-grid.component.ts
// ================================================================

import { Component, Input, Output, EventEmitter, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import {MatMenu, MatMenuItem, MatMenuModule, MatMenuTrigger} from '@angular/material/menu';
import { BadgeCardComponent } from '../badge-card/badge-card.component';
import { Badge, BadgeRarity, UserBadge } from '../../../../../../shared-models/src/lib/rewards/badge.model';

export type BadgeFilter = 'all' | 'unlocked' | 'locked' | 'in-progress';
export type BadgeSortBy = 'name' | 'rarity' | 'date' | 'xp';

export interface BadgeWithProgress {
  badge: Badge;
  userBadge?: UserBadge;
  progress?: number;
}

@Component({
  selector: 'app-badges-grid',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    BadgeCardComponent,
    MatMenuTrigger,
    MatMenu,
    MatMenuItem
  ],
  templateUrl: './badges-grid.component.html',
  styleUrls: ['./badges-grid.component.scss']
})
export class BadgesGridComponent {
  // ===== INPUTS =====

  @Input() set badges(value: BadgeWithProgress[]) {
    this._badges.set(value || []);
  }

  @Input() loading = false;
  @Input() showFilters = true;
  @Input() showSort = true;
  @Input() columns: number | 'auto' = 'auto'; // 'auto' ou nombre fixe
  @Input() cardSize: 'small' | 'medium' | 'large' = 'medium';
  @Input() emptyStateTitle = 'Aucun badge';
  @Input() emptyStateMessage = 'Vous n\'avez pas encore de badges';
  @Input() emptyStateIcon = 'military_tech';

  // ===== OUTPUTS =====

  @Output() badgeClick = new EventEmitter<Badge>();
  @Output() badgeShare = new EventEmitter<Badge>();
  @Output() filterChange = new EventEmitter<BadgeFilter>();
  @Output() sortChange = new EventEmitter<BadgeSortBy>();

  // ===== SIGNALS =====

  private _badges = signal<BadgeWithProgress[]>([]);
  currentFilter = signal<BadgeFilter>('all');
  currentSort = signal<BadgeSortBy>('date');

  // ===== COMPUTED =====

  /**
   * Badges filtrés
   */
  filteredBadges = computed(() => {
    const badges = this._badges();
    const filter = this.currentFilter();

    switch (filter) {
      case 'unlocked':
        return badges.filter(b => b.userBadge);

      case 'locked':
        return badges.filter(b => !b.userBadge && (!b.progress || b.progress === 0));

      case 'in-progress':
        return badges.filter(b => !b.userBadge && b.progress && b.progress > 0);

      case 'all':
      default:
        return badges;
    }
  });

  /**
   * Badges triés
   */
  sortedBadges = computed(() => {
    const badges = [...this.filteredBadges()];
    const sortBy = this.currentSort();

    switch (sortBy) {
      case 'name':
        return badges.sort((a, b) =>
          a.badge.name.localeCompare(b.badge.name)
        );

      case 'rarity':
        const rarityOrder: Record<BadgeRarity, number> = {
          legendary: 0,
          epic: 1,
          rare: 2,
          common: 3
        };
        return badges.sort((a, b) =>
          rarityOrder[a.badge.rarity] - rarityOrder[b.badge.rarity]
        );

      case 'date':
        return badges.sort((a, b) => {
          const dateA = a.userBadge?.earned_at
            ? new Date(a.userBadge.earned_at).getTime()
            : 0;
          const dateB = b.userBadge?.earned_at
            ? new Date(b.userBadge.earned_at).getTime()
            : 0;
          return dateB - dateA; // Plus récent en premier
        });

      case 'xp':
        return badges.sort((a, b) =>
          b.badge.xp_required - a.badge.xp_required
        );

      default:
        return badges;
    }
  });

  /**
   * Statistiques des badges
   */
  stats = computed(() => {
    const badges = this._badges();
    const unlocked = badges.filter(b => b.userBadge).length;
    const inProgress = badges.filter(b => !b.userBadge && b.progress && b.progress > 0).length;
    const locked = badges.filter(b => !b.userBadge && (!b.progress || b.progress === 0)).length;
    const total = badges.length;
    const completionRate = total > 0 ? Math.round((unlocked / total) * 100) : 0;

    return {
      total,
      unlocked,
      inProgress,
      locked,
      completionRate
    };
  });

  /**
   * Y a-t-il des badges à afficher ?
   */
  hasBadges = computed(() => this._badges().length > 0);

  /**
   * Y a-t-il des résultats après filtrage ?
   */
  hasResults = computed(() => this.sortedBadges().length > 0);

  /**
   * Empty state à afficher ?
   */
  showEmptyState = computed(() => !this.loading && !this.hasResults());

  /**
   * Classes CSS pour la grid
   */
  gridClasses = computed(() => {
    const classes = ['badges-grid'];

    if (typeof this.columns === 'number') {
      classes.push(`grid-cols-${this.columns}`);
    } else {
      classes.push('grid-cols-auto');
    }

    return classes.join(' ');
  });

  // ===== FILTERS =====

  filters: Array<{ value: BadgeFilter; label: string; icon: string }> = [
    { value: 'all', label: 'Tous', icon: 'grid_view' },
    { value: 'unlocked', label: 'Débloqués', icon: 'check_circle' },
    { value: 'in-progress', label: 'En cours', icon: 'schedule' },
    { value: 'locked', label: 'Verrouillés', icon: 'lock' }
  ];

  sortOptions: Array<{ value: BadgeSortBy; label: string; icon: string }> = [
    { value: 'date', label: 'Date', icon: 'event' },
    { value: 'rarity', label: 'Rareté', icon: 'star' },
    { value: 'name', label: 'Nom', icon: 'sort_by_alpha' },
    { value: 'xp', label: 'XP', icon: 'trending_up' }
  ];

  // ===== METHODS =====

  /**
   * Changer le filtre
   */
  setFilter(filter: BadgeFilter) {
    this.currentFilter.set(filter);
    this.filterChange.emit(filter);
  }

  /**
   * Changer le tri
   */
  setSort(sortBy: BadgeSortBy) {
    this.currentSort.set(sortBy);
    this.sortChange.emit(sortBy);
  }

  /**
   * Click sur un badge
   */
  onBadgeClick(badgeData: BadgeWithProgress) {
    this.badgeClick.emit(badgeData.badge);
  }

  /**
   * Partager un badge
   */
  onBadgeShare(badgeData: BadgeWithProgress) {
    this.badgeShare.emit(badgeData.badge);
  }

  /**
   * Générer des skeletons pour le loading
   */
  getSkeletons(): number[] {
    return Array.from({ length: 6 }, (_, i) => i);
  }

  /**
   * Track by pour la performance
   */
  trackByBadge(index: number, item: BadgeWithProgress): number {
    return item.badge.id;
  }
}
