// ================================================================
// USERS BADGES COMPONENT - TYPESCRIPT
// projects/admin-app/src/app/features/rewards/components/users-badges/users-badges.component.ts
// ================================================================

import { Component, OnInit, signal, computed } from '@angular/core';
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
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatBadgeModule } from '@angular/material/badge';
import { RewardsAdminService } from '../../services/rewards-admin.service';

interface UserBadgeInfo {
  userId: number;
  userName: string;
  userLevel: number;
  totalXp: number;
  badgesCount: number;
  badges: {
    id: number;
    name: string;
    icon: string | null;
    rarity: string;
    earnedAt: Date;
  }[];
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
    MatBadgeModule
  ],
  templateUrl: './users-badges.component.html',
  styleUrls: ['./users-badges.component.scss']
})
export class UsersBadgesComponent implements OnInit {
  loading = signal(false);
  users = signal<UserBadgeInfo[]>([]);
  allBadges = signal<Badge[]>([]);

  // Pagination
  currentPage = signal(1);
  pageSize = signal(20);
  totalUsers = signal(0);

  // Filters
  searchQuery = signal('');
  minBadges = signal<number | null>(null);
  selectedRarity = signal<string>('all');

  // Stats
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
        user.badgesCount > (top?.badgesCount || 0) ? user : top
      , usersData[0]);

    return {
      totalUsers: this.totalUsers(),
      totalBadgesEarned,
      avgBadgesPerUser,
      topUser
    };
  });

  // Rarity options
  rarityOptions = [
    { value: 'all', label: 'Toutes les raretés', color: '#6b7280' },
    { value: 'common', label: 'Commun', color: '#9ca3af' },
    { value: 'rare', label: 'Rare', color: '#3b82f6' },
    { value: 'epic', label: 'Épique', color: '#8b5cf6' },
    { value: 'legendary', label: 'Légendaire', color: '#f59e0b' }
  ];

  displayedColumns = ['user', 'level', 'xp', 'badges', 'actions'];

  constructor(
    private rewardsService: RewardsAdminService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.loadUsers();
    this.loadAllBadges();
  }

  /**
   * 📋 Charger les utilisateurs avec leurs badges
   */
  loadUsers(): void {
    this.loading.set(true);

    // ✅ API réelle activée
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
      error: (error: any) => {
        console.error('Erreur chargement utilisateurs:', error);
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
   * 📄 Changer de page
   */
  onPageChange(event: PageEvent): void {
    this.currentPage.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadUsers();
  }

  /**
   * 🔄 Rafraîchir
   */
  refresh(): void {
    this.loadUsers();
  }

  /**
   * 🎁 Débloquer badge pour utilisateur
   */
  unlockBadge(userId: number, userName: string): void {
    // Ouvrir dialog pour choisir le badge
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

    // ✅ CORRIGÉ : unlockBadgeForUser au lieu de unlockBadge
    this.rewardsService.unlockBadgeForUser(badgeId, userId).subscribe({
      next: (response: any) => {
        console.log('Badge débloqué:', response);
        this.loadUsers(); // Recharger la liste
        // TODO: Afficher un message de succès via MatSnackBar
      },
      error: (error: any) => {
        console.error('Erreur déblocage badge:', error);
        this.loading.set(false);
        // TODO: Afficher un message d'erreur via MatSnackBar
      }
    });
  }

  /**
   * 👁️ Voir les badges d'un utilisateur
   */
  viewUserBadges(userId: number, userName: string): void {
    // TODO: Naviguer vers une page détaillée ou ouvrir un dialog
    console.log('Voir badges de', userName, userId);
  }

  /**
   * 🎨 Obtenir la couleur selon la rareté
   */
  getRarityColor(rarity: string): string {
    const option = this.rarityOptions.find(r => r.value === rarity);
    return option?.color || '#6b7280';
  }

  /**
   * 🎨 Obtenir le label selon la rareté
   */
  getRarityLabel(rarity: string): string {
    const option = this.rarityOptions.find(r => r.value === rarity);
    return option?.label || rarity;
  }

  /**
   * 🎨 Obtenir la couleur du niveau
   */
  getLevelColor(level: number): string {
    if (level >= 20) return '#f59e0b'; // Gold
    if (level >= 10) return '#8b5cf6'; // Purple
    if (level >= 5) return '#3b82f6'; // Blue
    return '#10b981'; // Green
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
   * 🧪 Générer des données de test
   */
  private generateMockUsers(): UserBadgeInfo[] {
    return Array.from({ length: 20 }, (_, i) => ({
      userId: i + 1,
      userName: `Utilisateur ${i + 1}`,
      userLevel: Math.floor(Math.random() * 25) + 1,
      totalXp: Math.floor(Math.random() * 10000) + 100,
      badgesCount: Math.floor(Math.random() * 15),
      badges: Array.from({ length: Math.floor(Math.random() * 5) }, (_, j) => ({
        id: j + 1,
        name: `Badge ${j + 1}`,
        icon: 'star',
        rarity: ['common', 'rare', 'epic', 'legendary'][Math.floor(Math.random() * 4)],
        earnedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
      }))
    }));
  }

  /**
   * 🔄 TrackBy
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
    <h2 mat-dialog-title>
      <mat-icon>card_giftcard</mat-icon>
      Débloquer un badge
    </h2>

    <mat-dialog-content>
      <p class="dialog-subtitle">
        Sélectionnez un badge à débloquer pour <strong>{{ data.userName }}</strong>
      </p>

      <mat-form-field appearance="outline">
        <mat-label>Badge</mat-label>
        <mat-select [(ngModel)]="selectedBadgeId">
          <mat-option *ngFor="let badge of data.availableBadges" [value]="badge.id">
            <div class="badge-option">
              <mat-icon>{{ badge.icon || 'star' }}</mat-icon>
              <span>{{ badge.name }}</span>
              <span class="badge-rarity" [style.color]="getRarityColor(badge.rarity)">
                {{ getRarityLabel(badge.rarity) }}
              </span>
            </div>
          </mat-option>
        </mat-select>
      </mat-form-field>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button (click)="onCancel()">Annuler</button>
      <button mat-raised-button color="primary"
              [disabled]="!selectedBadgeId"
              (click)="onConfirm()">
        <mat-icon>check</mat-icon>
        Débloquer
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-subtitle {
      margin-bottom: 1.5rem;
      color: var(--text-secondary);
    }

    .badge-option {
      display: flex;
      align-items: center;
      gap: 0.75rem;

      mat-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
      }

      .badge-rarity {
        margin-left: auto;
        font-size: 0.75rem;
        font-weight: 600;
      }
    }

    mat-dialog-actions {
      padding: 1rem 1.5rem !important;
    }
  `]
})
export class UnlockBadgeDialogComponent {
  selectedBadgeId: number | null = null;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    private dialogRef: MatDialogRef<UnlockBadgeDialogComponent>
  ) {}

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

// Import nécessaire pour @Inject
import { Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
