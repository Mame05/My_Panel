// ================================================================
// USERS BADGES COMPONENT - TYPESCRIPT COMPLET
// projects/admin-app/src/app/features/rewards/components/users-badges/users-badges.component.ts
// ================================================================

import { Component, OnInit, signal, computed, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatDialog, MatDialogModule, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatBadgeModule } from '@angular/material/badge';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatRippleModule } from '@angular/material/core';

import { RewardsAdminService } from '../../services/rewards-admin.service';

// ===== INTERFACES =====
interface UserBadgeInfo {
  userId: number;
  userName: string;
  userEmail: string;
  userLevel: number;
  totalXp: number;
  badgesCount: number;
  badges: Array<{
    id: number;
    name: string;
    icon: string | null;
    rarity: string;
    earnedAt: Date;
  }>;
}

interface Badge {
  id: number;
  name: string;
  description: string | null;
  icon: string | null;
  rarity: string;
  xp_required: number;
  is_active: boolean;
}

@Component({
  selector: 'app-users-badges',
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
    MatFormFieldModule,
    MatInputModule,
    MatTableModule,
    MatPaginatorModule,
    MatDialogModule,
    MatBadgeModule,
    MatSnackBarModule,
    MatRippleModule
  ],
  templateUrl: './users-badges.component.html',
  styleUrls: ['./users-badges.component.scss']
})
export class UsersBadgesComponent implements OnInit {
  // ===== SERVICES =====
  constructor(
    private rewardsService: RewardsAdminService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) {}

  // ===== STATE =====
  loading = signal(false);
  users = signal<UserBadgeInfo[]>([]);
  allBadges = signal<Badge[]>([]);

  // ===== PAGINATION =====
  currentPage = signal(1);
  pageSize = signal(20);
  totalUsers = signal(0);

  // ===== FILTERS =====
  searchQuery = signal('');
  minBadges = signal<number | null>(null);
  selectedRarity = signal<string>('all');

  // ===== STATS =====
  stats = computed(() => {
    const usersData = this.users();
    if (usersData.length === 0) {
      return {
        totalUsers: 0,
        totalBadgesEarned: 0,
        avgBadgesPerUser: 0,
        topUser: null
      };
    }

    const totalBadgesEarned = usersData.reduce((sum, u) => sum + u.badgesCount, 0);
    const avgBadgesPerUser = Math.round(totalBadgesEarned / usersData.length * 10) / 10;

    const topUser = usersData.reduce((top, user) =>
        user.badgesCount > (top?.badgesCount || 0) ? user : top,
      usersData[0]
    );

    return {
      totalUsers: this.totalUsers(),
      totalBadgesEarned,
      avgBadgesPerUser,
      topUser
    };
  });

  // ===== OPTIONS =====
  rarityOptions = [
    { value: 'all', label: 'Toutes les raretés', color: '#6b7280' },
    { value: 'common', label: 'Commun', color: '#9ca3af' },
    { value: 'rare', label: 'Rare', color: '#3b82f6' },
    { value: 'epic', label: 'Épique', color: '#8b5cf6' },
    { value: 'legendary', label: 'Légendaire', color: '#f59e0b' }
  ];

  displayedColumns = ['user', 'level', 'xp', 'badges', 'actions'];

  // ===== LIFECYCLE =====
  ngOnInit(): void {
    this.loadUsers();
    this.loadAllBadges();
  }

  // ================================================================
  // DATA LOADING
  // ================================================================

  /**
   * 📋 Charger les utilisateurs avec leurs badges
   */
  loadUsers(): void {
    this.loading.set(true);

    this.rewardsService.getUsersWithBadges(
      this.currentPage(),
      this.pageSize(),
      this.searchQuery() || undefined,
      this.minBadges() || undefined,
      this.selectedRarity() !== 'all' ? this.selectedRarity() : undefined
    ).subscribe({
      next: (response) => {
        this.users.set(response.data);
        this.totalUsers.set(response.meta.total);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Erreur chargement utilisateurs:', error);
        this.snackBar.open('Erreur lors du chargement des utilisateurs', 'Fermer', {
          duration: 3000
        });
        this.users.set([]);
        this.loading.set(false);
      }
    });
  }

  /**
   * 🎖️ Charger tous les badges disponibles
   */
  loadAllBadges(): void {
    this.rewardsService.getAllBadges().subscribe({
      next: (badges) => {
        this.allBadges.set(badges);
      },
      error: (error) => {
        console.error('Erreur chargement badges:', error);
      }
    });
  }

  // ================================================================
  // FILTER & SEARCH
  // ================================================================

  /**
   * 🔍 Rechercher
   */
  onSearch(): void {
    this.currentPage.set(1);
    this.loadUsers();
  }

  /**
   * 🔄 Changer de filtre
   */
  onFilterChange(): void {
    this.currentPage.set(1);
    this.loadUsers();
  }

  /**
   * ❌ Effacer les filtres
   */
  clearFilters(): void {
    this.searchQuery.set('');
    this.minBadges.set(null);
    this.selectedRarity.set('all');
    this.currentPage.set(1);
    this.loadUsers();
  }

  /**
   * 📊 Vérifie si des filtres sont actifs
   */
  hasActiveFilters(): boolean {
    return !!(
      this.searchQuery() ||
      this.minBadges() !== null ||
      this.selectedRarity() !== 'all'
    );
  }

  /**
   * 🔢 Compte les filtres actifs
   */
  getActiveFiltersCount(): number {
    let count = 0;
    if (this.searchQuery()) count++;
    if (this.minBadges() !== null && this.minBadges()! > 0) count++;
    if (this.selectedRarity() !== 'all') count++;
    return count;
  }

  // ================================================================
  // PAGINATION
  // ================================================================

  /**
   * 📄 Changer de page
   */
  onPageChange(event: PageEvent): void {
    this.currentPage.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadUsers();
  }

  // ================================================================
  // ACTIONS
  // ================================================================

  /**
   * 🔄 Rafraîchir
   */
  refresh(): void {
    this.loadUsers();
    this.snackBar.open('Liste actualisée', 'OK', { duration: 2000 });
  }

  /**
   * 🎁 Débloquer badge pour utilisateur
   */
  unlockBadge(userId: number, userName: string): void {
    const dialogRef = this.dialog.open(UnlockBadgeDialogComponent, {
      width: '600px',
      data: {
        userId,
        userName,
        availableBadges: this.allBadges()
      }
    });

    dialogRef.afterClosed().subscribe(badgeId => {
      if (badgeId) {
        this.performUnlock(userId, badgeId);
      }
    });
  }

  /**
   * 🔓 Exécuter le déblocage
   */
  private performUnlock(userId: number, badgeId: number): void {
    this.loading.set(true);

    this.rewardsService.unlockBadgeForUser(badgeId, userId).subscribe({
      next: (response) => {
        console.log('Badge débloqué:', response);
        this.snackBar.open('Badge débloqué avec succès', 'OK', { duration: 2000 });
        this.loadUsers();
      },
      error: (error) => {
        console.error('Erreur déblocage badge:', error);
        const message = error.error?.message || 'Erreur lors du déblocage du badge';
        this.snackBar.open(message, 'Fermer', { duration: 3000 });
        this.loading.set(false);
      }
    });
  }

  /**
   * 👁️ Voir les badges d'un utilisateur
   */
  viewUserBadges(userId: number, userName: string): void {
    // TODO: Implémenter la vue détaillée ou ouvrir un dialog
    console.log('Voir badges de', userName, userId);
    this.snackBar.open(`Voir les badges de ${userName} (à venir)`, 'OK', { duration: 2000 });
  }

  // ================================================================
  // HELPERS & UTILITIES
  // ================================================================

  /**
   * 🎨 Obtenir la couleur selon la rareté
   */
  getRarityColor(rarity: string): string {
    const colors: Record<string, string> = {
      common: '#9ca3af',
      rare: '#3b82f6',
      epic: '#8b5cf6',
      legendary: '#f59e0b'
    };
    return colors[rarity] || '#6b7280';
  }

  /**
   * 🏷️ Obtenir le label selon la rareté
   */
  getRarityLabel(rarity: string): string {
    const labels: Record<string, string> = {
      common: 'Commun',
      rare: 'Rare',
      epic: 'Épique',
      legendary: 'Légendaire'
    };
    return labels[rarity] || rarity;
  }

  /**
   * 🎨 Générer un gradient pour l'avatar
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
   * 🎨 Générer un gradient pour le niveau
   */
  getLevelGradient(level: number): string {
    if (level >= 20) return 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)';
    if (level >= 10) return 'linear-gradient(135deg, #8b5cf6 0%, #a78bfa 100%)';
    if (level >= 5) return 'linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)';
    return 'linear-gradient(135deg, #10b981 0%, #34d399 100%)';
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
   * 🎯 Formater les nombres
   */
  formatNumber(num: number): string {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toString();
  }

  /**
   * 🔄 TrackBy pour optimisation
   */
  trackByUserId(index: number, user: UserBadgeInfo): number {
    return user.userId;
  }
}

// ================================================================
// DIALOG COMPONENT - DÉBLOCAGE BADGE
// ================================================================
@Component({
  selector: 'app-unlock-badge-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatSelectModule,
    FormsModule
  ],
  template: `
    <div class="unlock-badge-dialog">
      <h2 mat-dialog-title>
        <mat-icon>card_giftcard</mat-icon>
        Débloquer un badge
      </h2>

      <mat-dialog-content>
        <p class="dialog-subtitle">
          Sélectionnez un badge à débloquer pour <strong>{{ data.userName }}</strong>
        </p>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Choisir un badge</mat-label>
          <mat-select [(ngModel)]="selectedBadgeId">
            @for (badge of data.availableBadges; track badge.id) {
              <mat-option [value]="badge.id">
                <div class="badge-option">
                  <div class="badge-icon-mini" [style.background]="getRarityColor(badge.rarity)">
                    @if (badge.icon) {
                      <mat-icon>{{ badge.icon }}</mat-icon>
                    } @else {
                      <span>{{ badge.name[0] }}</span>
                    }
                  </div>
                  <div class="badge-details">
                    <span class="badge-name">{{ badge.name }}</span>
                    <span class="badge-xp">{{ badge.xp_required }} XP</span>
                  </div>
                  <span class="badge-rarity" [style.color]="getRarityColor(badge.rarity)">
                    {{ getRarityLabel(badge.rarity) }}
                  </span>
                </div>
              </mat-option>
            }
          </mat-select>
          <mat-hint>Sélectionnez le badge à attribuer à cet utilisateur</mat-hint>
        </mat-form-field>

        @if (selectedBadge()) {
          <div class="selected-badge-preview">
            <div class="preview-icon" [style.background]="getRarityColor(selectedBadge()!.rarity)">
              @if (selectedBadge()!.icon) {
                <mat-icon>{{ selectedBadge()!.icon }}</mat-icon>
              } @else {
                <span>{{ selectedBadge()!.name[0] }}</span>
              }
            </div>
            <div class="preview-info">
              <h4>{{ selectedBadge()!.name }}</h4>
              <p>{{ selectedBadge()!.description || 'Aucune description' }}</p>
            </div>
          </div>
        }
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button (click)="onCancel()">
          <mat-icon>close</mat-icon>
          Annuler
        </button>
        <button mat-raised-button
                color="primary"
                [disabled]="!selectedBadgeId"
                (click)="onConfirm()">
          <mat-icon>check</mat-icon>
          Débloquer le badge
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .unlock-badge-dialog {
      h2 {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        font-size: 1.5rem;
        font-weight: 600;
        color: #1f2937;
        margin: 0;

        mat-icon {
          color: #f97316;
          font-size: 28px;
          width: 28px;
          height: 28px;
        }
      }
    }

    mat-dialog-content {
      min-height: 200px;
      padding: 1.5rem 0;
    }

    .dialog-subtitle {
      margin-bottom: 1.5rem;
      color: #6b7280;
      font-size: 0.95rem;

      strong {
        color: #1f2937;
      }
    }

    .full-width {
      width: 100%;
    }

    .badge-option {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.375rem 0;

      .badge-icon-mini {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;

        mat-icon {
          font-size: 18px !important;
          width: 18px !important;
          height: 18px !important;
          color: white !important;
        }

        span {
          font-size: 14px;
          font-weight: 700;
          color: white;
        }
      }

      .badge-details {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 0.125rem;

        .badge-name {
          font-weight: 500;
          color: #1f2937;
          font-size: 0.9rem;
        }

        .badge-xp {
          font-size: 0.75rem;
          color: #6b7280;
        }
      }

      .badge-rarity {
        font-size: 0.75rem;
        font-weight: 600;
        text-transform: uppercase;
      }
    }

    .selected-badge-preview {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 1rem;
      background: #f9fafb;
      border-radius: 12px;
      margin-top: 1rem;

      .preview-icon {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);

        mat-icon {
          font-size: 32px !important;
          width: 32px !important;
          height: 32px !important;
          color: white !important;
        }

        span {
          font-size: 24px;
          font-weight: 700;
          color: white;
        }
      }

      .preview-info {
        flex: 1;

        h4 {
          font-size: 1rem;
          font-weight: 600;
          color: #1f2937;
          margin: 0 0 0.25rem 0;
        }

        p {
          font-size: 0.8rem;
          color: #6b7280;
          margin: 0;
        }
      }
    }

    mat-dialog-actions {
      padding: 1rem 0 0 0;
      margin-top: 1.5rem;
      border-top: 1px solid #f3f4f6;

      button {
        border-radius: 8px;

        mat-icon {
          font-size: 18px;
          width: 18px;
          height: 18px;
          margin-right: 0.375rem;
        }
      }
    }
  `]
})
export class UnlockBadgeDialogComponent {
  selectedBadgeId: number | null = null;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    private dialogRef: MatDialogRef<UnlockBadgeDialogComponent>
  ) {}

  selectedBadge = computed(() => {
    if (!this.selectedBadgeId) return null;
    return this.data.availableBadges.find((b: Badge) => b.id === this.selectedBadgeId);
  });

  onCancel(): void {
    this.dialogRef.close();
  }

  onConfirm(): void {
    this.dialogRef.close(this.selectedBadgeId);
  }

  getRarityColor(rarity: string): string {
    const colors: Record<string, string> = {
      common: '#9ca3af',
      rare: '#3b82f6',
      epic: '#8b5cf6',
      legendary: '#f59e0b'
    };
    return colors[rarity] || '#6b7280';
  }

  getRarityLabel(rarity: string): string {
    const labels: Record<string, string> = {
      common: 'Commun',
      rare: 'Rare',
      epic: 'Épique',
      legendary: 'Légendaire'
    };
    return labels[rarity] || rarity;
  }
}
