// ================================================================
// BADGE UNLOCK COMPONENT - TYPESCRIPT CORRIGÉ
// projects/admin-app/src/app/features/rewards/components/badge-unlock/badge-unlock.component.ts
// ================================================================

import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatStepperModule } from '@angular/material/stepper';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import {
  RewardsAdminService,
  User,        // ✅ Import depuis le service
  Badge,       // ✅ Import depuis le service
  UserBadge    // ✅ Import depuis le service
} from '../../services/rewards-admin.service';

// ❌ SUPPRIMER TOUTES LES INTERFACES LOCALES (lignes 23-52)
// Ne pas redéfinir User, UserBadge, Badge ici !

@Component({
  selector: 'app-badge-unlock',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatStepperModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatChipsModule,
    MatTooltipModule,
    MatDividerModule
  ],
  templateUrl: './badge-unlock.component.html',
  styleUrls: ['./badge-unlock.component.scss']
})
export class BadgeUnlockComponent implements OnInit {
  loading = signal(false);

  // Step 1: User Selection
  searchQuery = signal('');
  searchResults = signal<User[]>([]);
  selectedUser = signal<User | null>(null);
  userBadges = signal<UserBadge[]>([]);

  // Step 2: Badge Selection
  allBadges = signal<Badge[]>([]);
  selectedBadge = signal<Badge | null>(null);
  filterRarity = signal<string>('all');

  // Step 3: Confirmation
  unlockLoading = signal(false);
  unlockSuccess = signal(false);
  unlockError = signal<string | null>(null);

  // Computed
  filteredBadges = computed(() => {
    const badges = this.allBadges();
    const filter = this.filterRarity();

    if (filter === 'all') {
      return badges;
    }

    return badges.filter(b => b.rarity === filter);
  });

  availableBadges = computed(() => {
    // ✅ CORRIGÉ : UserBadge a badge_id, pas id
    const userBadgeIds = this.userBadges().map(b => b.badge_id);
    return this.filteredBadges().filter(b => !userBadgeIds.includes(b.id));
  });

  rarityOptions = [
    { value: 'all', label: 'Toutes', color: '#6b7280' },
    { value: 'common', label: 'Commun', color: '#9ca3af' },
    { value: 'rare', label: 'Rare', color: '#3b82f6' },
    { value: 'epic', label: 'Épique', color: '#8b5cf6' },
    { value: 'legendary', label: 'Légendaire', color: '#f59e0b' }
  ];

  constructor(private rewardsService: RewardsAdminService) {}

  ngOnInit(): void {
    this.loadAllBadges();
  }

  /**
   * 🔍 Rechercher un utilisateur
   */
  searchUser(): void {
    const query = this.searchQuery().trim();

    if (!query || query.length < 2) {
      this.searchResults.set([]);
      return;
    }

    this.loading.set(true);

    this.rewardsService.searchUsers(query, 10).subscribe({
      next: (users) => {
        this.searchResults.set(users);
        this.loading.set(false);
      },
      error: (error: any) => {
        console.error('Erreur recherche:', error);
        this.searchResults.set([]);
        this.loading.set(false);
      }
    });
  }

  /**
   * 👤 Sélectionner un utilisateur
   */
  selectUser(user: User): void {
    this.selectedUser.set(user);
    this.searchResults.set([]);
    this.loadUserBadges(user.id);
  }

  /**
   * 🎖️ Charger les badges de l'utilisateur
   */
  loadUserBadges(userId: number): void {
    this.loading.set(true);

    this.rewardsService.getUserBadges(userId).subscribe({
      next: (response) => {
        this.userBadges.set(response.earned);
        this.loading.set(false);
      },
      error: (error: any) => {
        console.error('Erreur chargement badges utilisateur:', error);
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
        this.allBadges.set(badges.filter(b => b.is_active));
      },
      error: (error: any) => {
        console.error('Erreur chargement badges:', error);
      }
    });
  }

  /**
   * 🎯 Sélectionner un badge
   */
  selectBadge(badge: Badge): void {
    this.selectedBadge.set(badge);
  }

  /**
   * 🔓 Débloquer le badge
   */
  confirmUnlock(): void {
    const user = this.selectedUser();
    const badge = this.selectedBadge();

    if (!user || !badge) {
      return;
    }

    this.unlockLoading.set(true);
    this.unlockError.set(null);

    this.rewardsService.unlockBadgeForUser(badge.id, user.id).subscribe({
      next: (response: any) => {
        console.log('Badge débloqué:', response);
        this.unlockSuccess.set(true);
        this.unlockLoading.set(false);

        // Recharger les badges de l'utilisateur
        this.loadUserBadges(user.id);
      },
      error: (error: any) => {
        console.error('Erreur déblocage:', error);
        this.unlockError.set(
          error.error?.message || 'Une erreur est survenue lors du déblocage'
        );
        this.unlockLoading.set(false);
      }
    });
  }

  /**
   * 🔄 Recommencer
   */
  reset(): void {
    this.selectedUser.set(null);
    this.selectedBadge.set(null);
    this.searchQuery.set('');
    this.searchResults.set([]);
    this.userBadges.set([]);
    this.unlockSuccess.set(false);
    this.unlockError.set(null);
    this.filterRarity.set('all');
  }

  /**
   * ❌ Désélectionner l'utilisateur
   */
  clearUser(): void {
    this.selectedUser.set(null);
    this.userBadges.set([]);
    this.selectedBadge.set(null);
    this.searchQuery.set('');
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
    if (level >= 20) return '#f59e0b';
    if (level >= 10) return '#8b5cf6';
    if (level >= 5) return '#3b82f6';
    return '#10b981';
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
   * 📅 Formater la date
   */
  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  /**
   * 🔄 TrackBy
   */
  trackByBadgeId(index: number, badge: Badge | UserBadge): number {
    // ✅ CORRIGÉ : UserBadge a badge_id, Badge a id
    return 'badge_id' in badge ? badge.badge_id : badge.id;
  }

  trackByUserId(index: number, user: User): number {
    return user.id;
  }
}
