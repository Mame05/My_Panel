// ================================================================
// BADGES LIST - TYPESCRIPT
// projects/admin-app/src/app/features/rewards/components/badges-list/badges-list.component.ts
// ================================================================

import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatMenuModule } from '@angular/material/menu';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import {
  RewardsAdminService,
  Badge
} from '../../services/rewards-admin.service';

@Component({
  selector: 'app-badges-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatChipsModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatCheckboxModule,
    MatMenuModule,
    MatSlideToggleModule,
    MatSnackBarModule,
    MatDialogModule
  ],
  templateUrl: './badges-list.component.html',
  styleUrls: ['./badges-list.component.scss']
})
export class BadgesListComponent implements OnInit {
  private router = inject(Router);
  private rewardsService = inject(RewardsAdminService);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);

  // State
  loading = signal(true);
  allBadges = signal<Badge[]>([]);
  selectedBadges = signal<Set<number>>(new Set());
  viewMode = signal<'grid' | 'list'>('grid');

  // Filters
  searchControl = new FormControl('');
  rarityFilter = new FormControl('all');
  statusFilter = new FormControl('all');
  sortBy = new FormControl('name');

  // Computed
  filteredBadges = computed(() => {
    let badges = this.allBadges();
    const search = this.searchControl.value?.toLowerCase() || '';
    const rarity = this.rarityFilter.value;
    const status = this.statusFilter.value;

    // Search filter
    if (search) {
      badges = badges.filter(b =>
        b.name.toLowerCase().includes(search) ||
        b.description?.toLowerCase().includes(search)
      );
    }

    // Rarity filter
    if (rarity && rarity !== 'all') {
      badges = badges.filter(b => b.rarity === rarity);
    }

    // Status filter
    if (status === 'active') {
      badges = badges.filter(b => b.is_active);
    } else if (status === 'inactive') {
      badges = badges.filter(b => !b.is_active);
    }

    // Sort
    const sortField = this.sortBy.value || 'name';
    badges = [...badges].sort((a, b) => {
      switch (sortField) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'rarity':
          return this.getRarityOrder(a.rarity) - this.getRarityOrder(b.rarity);
        case 'xp':
          return a.xp_required - b.xp_required;
        case 'earned':
          return (b.earnedCount || 0) - (a.earnedCount || 0);
        default:
          return 0;
      }
    });

    return badges;
  });

  hasSelection = computed(() => this.selectedBadges().size > 0);
  allSelected = computed(() =>
    this.filteredBadges().length > 0 &&
    this.filteredBadges().every(b => this.selectedBadges().has(b.id))
  );

  rarityOptions = [
    { value: 'all', label: 'Toutes les raretés' },
    { value: 'common', label: 'Commun' },
    { value: 'rare', label: 'Rare' },
    { value: 'epic', label: 'Épique' },
    { value: 'legendary', label: 'Légendaire' }
  ];

  statusOptions = [
    { value: 'all', label: 'Tous les statuts' },
    { value: 'active', label: 'Actifs uniquement' },
    { value: 'inactive', label: 'Inactifs uniquement' }
  ];

  sortOptions = [
    { value: 'name', label: 'Nom' },
    { value: 'rarity', label: 'Rareté' },
    { value: 'xp', label: 'XP requis' },
    { value: 'earned', label: 'Plus obtenus' }
  ];

  ngOnInit(): void {
    this.loadBadges();
    this.setupFilters();
  }

  private setupFilters(): void {
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(() => {
      // Filtering is handled by computed signal
    });
  }

  private loadBadges(): void {
    this.loading.set(true);
    this.rewardsService.getAllBadges(true).subscribe({
      next: (badges) => {
        this.allBadges.set(badges);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error loading badges:', error);
        this.snackBar.open('Erreur lors du chargement des badges', 'Fermer', {
          duration: 3000
        });
        this.loading.set(false);
      }
    });
  }

  refresh(): void {
    this.loadBadges();
  }

  createBadge(): void {
    this.router.navigate(['/rewards/badges/new']);
  }

  editBadge(badge: Badge): void {
    this.router.navigate(['/rewards/badges', badge.id, 'edit']);
  }

  toggleBadge(badge: Badge): void {
    this.rewardsService.toggleBadgeActive(badge.id, !badge.is_active).subscribe({
      next: (updated) => {
        const index = this.allBadges().findIndex(b => b.id === badge.id);
        if (index !== -1) {
          const badges = [...this.allBadges()];
          badges[index] = updated;
          this.allBadges.set(badges);
        }
        this.snackBar.open(
          `Badge ${updated.is_active ? 'activé' : 'désactivé'}`,
          'OK',
          { duration: 2000 }
        );
      },
      error: (error) => {
        console.error('Error toggling badge:', error);
        this.snackBar.open('Erreur lors de la modification', 'Fermer', {
          duration: 3000
        });
      }
    });
  }

  deleteBadge(badge: Badge): void {
    if (confirm(`Êtes-vous sûr de vouloir supprimer le badge "${badge.name}" ?`)) {
      this.rewardsService.deleteBadge(badge.id).subscribe({
        next: () => {
          this.allBadges.set(this.allBadges().filter(b => b.id !== badge.id));
          this.snackBar.open('Badge supprimé', 'OK', { duration: 2000 });
        },
        error: (error) => {
          console.error('Error deleting badge:', error);
          this.snackBar.open('Erreur lors de la suppression', 'Fermer', {
            duration: 3000
          });
        }
      });
    }
  }

  // Selection
  toggleSelection(badge: Badge): void {
    const selected = new Set(this.selectedBadges());
    if (selected.has(badge.id)) {
      selected.delete(badge.id);
    } else {
      selected.add(badge.id);
    }
    this.selectedBadges.set(selected);
  }

  toggleSelectAll(): void {
    if (this.allSelected()) {
      this.selectedBadges.set(new Set());
    } else {
      this.selectedBadges.set(new Set(this.filteredBadges().map(b => b.id)));
    }
  }

  clearSelection(): void {
    this.selectedBadges.set(new Set());
  }

  // Bulk actions
  bulkActivate(): void {
    const ids = Array.from(this.selectedBadges());
    this.rewardsService.bulkToggleBadges(ids, true).subscribe({
      next: () => {
        this.loadBadges();
        this.clearSelection();
        this.snackBar.open(`${ids.length} badge(s) activé(s)`, 'OK', {
          duration: 2000
        });
      },
      error: (error) => {
        console.error('Error bulk activating:', error);
        this.snackBar.open('Erreur lors de l\'activation', 'Fermer', {
          duration: 3000
        });
      }
    });
  }

  bulkDeactivate(): void {
    const ids = Array.from(this.selectedBadges());
    this.rewardsService.bulkToggleBadges(ids, false).subscribe({
      next: () => {
        this.loadBadges();
        this.clearSelection();
        this.snackBar.open(`${ids.length} badge(s) désactivé(s)`, 'OK', {
          duration: 2000
        });
      },
      error: (error) => {
        console.error('Error bulk deactivating:', error);
        this.snackBar.open('Erreur lors de la désactivation', 'Fermer', {
          duration: 3000
        });
      }
    });
  }

  bulkDelete(): void {
    const ids = Array.from(this.selectedBadges());
    if (confirm(`Êtes-vous sûr de vouloir supprimer ${ids.length} badge(s) ?`)) {
      this.rewardsService.bulkDeleteBadges(ids).subscribe({
        next: () => {
          this.loadBadges();
          this.clearSelection();
          this.snackBar.open(`${ids.length} badge(s) supprimé(s)`, 'OK', {
            duration: 2000
          });
        },
        error: (error) => {
          console.error('Error bulk deleting:', error);
          this.snackBar.open('Erreur lors de la suppression', 'Fermer', {
            duration: 3000
          });
        }
      });
    }
  }

  // Utils
  getRarityColor(rarity: string): string {
    return this.rewardsService.getRarityColor(rarity);
  }

  getRarityLabel(rarity: string): string {
    return this.rewardsService.getRarityLabel(rarity);
  }

  private getRarityOrder(rarity: string): number {
    const order: Record<string, number> = {
      common: 0,
      rare: 1,
      epic: 2,
      legendary: 3
    };
    return order[rarity] || 0;
  }

  formatNumber(num: number): string {
    return new Intl.NumberFormat('fr-FR').format(num);
  }
}
