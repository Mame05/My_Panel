// ================================================================
// MY BADGES PAGE COMPONENT - TypeScript
// projects/panel-app/src/app/features/rewards/pages/my-badges/my-badges.component.ts
// ================================================================

import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import {
  BadgeCardComponent,
  BadgeProgressBarComponent,
  BadgeUnlockDialogComponent,
  BadgesGridComponent,
  BadgeWithProgress
} from 'shared-ui';
import { PanelRewardsService, Badge, UserBadge } from '../../services/panel-rewards.service';
import {BadgeDetailComponent} from '@panel/features/rewards/pages/badge-detail/badge-detail.component';

type TabView = 'all' | 'unlocked' | 'progress';

// Après les imports, ajouter :
const LEVEL_CONFIG = {
  XP_PER_LEVEL: 100,
  MAX_LEVEL: 999,
};

@Component({
  selector: 'app-my-badges',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    BadgeCardComponent,
    BadgeProgressBarComponent,
    BadgesGridComponent
  ],
  templateUrl: './my-badges.component.html',
  styleUrls: ['./my-badges.component.scss']
})
export class MyBadgesComponent implements OnInit {
  // ===== SERVICES =====
  private rewardsService = inject(PanelRewardsService);
  private dialog = inject(MatDialog);
  private router = inject(Router);

  // ===== SIGNALS =====
  loading = signal(true);
  refreshing = signal(false);
  currentTab = signal<TabView>('all');

  // Data
  earnedBadges = signal<UserBadge[]>([]);
  availableBadges = signal<Badge[]>([]);
  userProfile = signal<any>(null);

  // ===== COMPUTED =====

  /**
   * Tous les badges avec leur état
   */
  allBadges = computed<BadgeWithProgress[]>(() => {
    const earned = this.earnedBadges();
    const available = this.availableBadges();

    // Badges débloqués
    const unlockedBadges: BadgeWithProgress[] = earned.map(userBadge => ({
      badge: userBadge.badge!,
      userBadge,
      progress: 100
    }));

    // Badges disponibles (non débloqués)
    const lockedBadges: BadgeWithProgress[] = available.map(badge => ({
      badge,
      progress: this.calculateProgress(badge)
    }));

    return [...unlockedBadges, ...lockedBadges];
  });

  /**
   * Badges débloqués uniquement
   */
  unlockedBadges = computed<BadgeWithProgress[]>(() => {
    return this.allBadges().filter(b => b.userBadge);
  });

  /**
   * Badges en cours (progression >= 5% et < 100%)
   * ✅ Seuil minimum pour éviter d'afficher tous les badges comme "en cours"
   */
  inProgressBadges = computed<BadgeWithProgress[]>(() => {
    return this.allBadges().filter(
      b => !b.userBadge && b.progress && b.progress >= 5 && b.progress < 100
    );
  });

  /**
   * Badges verrouillés (progression < 5%)
   * ✅ Seuil : moins de 5% = badge verrouillé
   */
  lockedBadges = computed<BadgeWithProgress[]>(() => {
    return this.allBadges().filter(
      b => !b.userBadge && (!b.progress || b.progress < 5)
    );
  });

  /**
   * Statistiques globales
   */
  stats = computed(() => {
    const total = this.allBadges().length;
    const unlocked = this.unlockedBadges().length;
    const inProgress = this.inProgressBadges().length;
    const locked = this.lockedBadges().length;
    const completionRate = total > 0 ? Math.round((unlocked / total) * 100) : 0;

    // Répartition par rareté
    const rarityBreakdown = {
      common: 0,
      rare: 0,
      epic: 0,
      legendary: 0
    };

    this.unlockedBadges().forEach(b => {
      rarityBreakdown[b.badge.rarity]++;
    });

    return {
      total,
      unlocked,
      inProgress,
      locked,
      completionRate,
      rarityBreakdown
    };
  });

  /**
   * Prochain badge proche du déblocage
   */
  nextBadgeToUnlock = computed<BadgeWithProgress | null>(() => {
    const inProgress = this.inProgressBadges();
    if (inProgress.length === 0) return null;

    // Trier par progression décroissante
    const sorted = [...inProgress].sort((a, b) =>
      (b.progress || 0) - (a.progress || 0)
    );

    return sorted[0];
  });

  /**
   * Badges récemment débloqués (7 derniers jours)
   */
  recentlyUnlocked = computed<BadgeWithProgress[]>(() => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    return this.unlockedBadges().filter(b => {
      if (!b.userBadge?.earned_at) return false;
      const earnedDate = new Date(b.userBadge.earned_at);
      return earnedDate >= sevenDaysAgo;
    }).slice(0, 3); // Max 3
  });

  // ===== LIFECYCLE =====

  ngOnInit() {
    this.loadData();
  }

  // ===== DATA LOADING =====

  /**
   * Charger toutes les données
   */
  async loadData() {
    this.loading.set(true);

    try {
      // Charger en parallèle
      const [badgesData, profileData] = await Promise.all([
        this.rewardsService.getMyBadges().toPromise(),
        this.rewardsService.getMyProfile().toPromise()
      ]);

      if (badgesData) {
        this.earnedBadges.set(badgesData.earned);
        this.availableBadges.set(badgesData.available);
      }

      if (profileData) {
        this.userProfile.set(profileData);
      }
    } catch (error) {
      console.error('Error loading badges:', error);
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Rafraîchir les données
   */
  async refresh() {
    if (this.refreshing()) return;

    this.refreshing.set(true);
    await this.loadData();
    this.refreshing.set(false);
  }

  /**
   * Vérifier les nouveaux badges débloqués
   */
  async checkForNewBadges() {
    try {
      const newBadges = await this.rewardsService
        .checkUnlockableBadges()
        .toPromise();

      if (newBadges && newBadges.length > 0) {
        // Afficher les dialogs séquentiellement
        await this.showBadgeUnlockSequence(newBadges);

        // Recharger les données
        await this.loadData();
      }
    } catch (error) {
      console.error('Error checking badges:', error);
    }
  }

  // ===== BADGE UNLOCK DIALOG =====

  /**
   * Afficher une séquence de badges débloqués
   */
  private async showBadgeUnlockSequence(userBadges: UserBadge[]) {
    for (const userBadge of userBadges) {
      await this.showBadgeUnlock(userBadge);
    }
  }

  /**
   * Afficher le dialog de déblocage d'un badge
   */
  private showBadgeUnlock(userBadge: UserBadge): Promise<void> {
    return new Promise((resolve) => {
      this.rewardsService.getBadgeById(userBadge.badge_id).subscribe({
        next: (badge) => {
          const dialogRef = this.dialog.open(BadgeUnlockDialogComponent, {
            data: {
              badge,
              userBadge,
              xpEarned: badge.xp_required
            },
            maxWidth: '90vw',
            panelClass: 'badge-unlock-dialog-container',
            backdropClass: 'badge-unlock-backdrop',
            disableClose: false
          });

          dialogRef.afterClosed().subscribe(result => {
            if (result?.action === 'share') {
              this.shareBadge(result.badge);
            } else if (result?.action === 'viewAll') {
              this.currentTab.set('all');
            }
            resolve();
          });
        },
        error: () => resolve()
      });
    });
  }

  // ===== ACTIONS =====

  /**
   * Changer de tab
   */
  changeTab(tab: TabView) {
    this.currentTab.set(tab);
  }

  /**
   * Click sur un badge - Ouvre le dialog de détail
   */
  onBadgeClick(badge: Badge) {
    const badgeData = this.allBadges().find(b => b.badge.id === badge.id);
    if (!badgeData) return;

    const dialogData = {
      badge: badgeData.badge,
      userBadge: badgeData.userBadge,
      progress: badgeData.progress || 0,
      userXp: this.userProfile()?.user?.xp || 0
    };

    const dialogRef = this.dialog.open(BadgeDetailComponent, {
      data: dialogData,
      maxWidth: '90vw',
      panelClass: 'badge-detail-dialog-container'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result?.action === 'share') {
        this.shareBadge(result.badge);
      }
    });
  }

  /**
   * Partager un badge
   */
  shareBadge(badge: Badge) {
    if (navigator.share) {
      navigator.share({
        title: `Badge débloqué : ${badge.name}`,
        text: `Je viens de débloquer le badge "${badge.name}" ! 🎉`,
        url: window.location.href
      }).catch(() => {
        // Fallback: copier dans le presse-papier
        this.copyBadgeLink(badge);
      });
    } else {
      this.copyBadgeLink(badge);
    }
  }

  /**
   * Copier le lien du badge
   */
  private copyBadgeLink(badge: Badge) {
    const url = `${window.location.origin}/badges/${badge.id}`;
    navigator.clipboard.writeText(url).then(() => {
      console.log('Link copied!');
      // TODO: Afficher un snackbar
    });
  }

  /**
   * Naviguer vers le dashboard
   */
  goToDashboard() {
    this.router.navigate(['/dashboard']);
  }

  // ===== UTILITIES =====

  /**
   * Calculer la progression d'un badge
   * Basé sur l'XP utilisateur vs xp_required du badge
   */
  private calculateProgress(badge: Badge): number {
    const profile = this.userProfile();
    if (!profile?.user?.xp) return 0;

    const userXp = profile.user.xp;
    const requiredXp = badge.xp_required;

    // Si pas d'XP requis, badge impossible à obtenir par XP
    if (requiredXp === 0) return 0;

    // Calculer pourcentage
    const progress = Math.min((userXp / requiredXp) * 100, 100);

    // Arrondir à l'entier
    return Math.round(progress);
  }

  /**
   * Formater XP
   */
  formatXp(xp: number | undefined | null): string {
    if (!xp && xp !== 0) return '0';
    if (xp >= 1000) {
      return `${(xp / 1000).toFixed(1)}k`;
    }
    return xp.toString();
  }

  /**
   * Formater nombre
   */
  formatNumber(num: number | undefined | null): string {
    if (!num && num !== 0) return '0';
    return new Intl.NumberFormat('fr-FR').format(num);
  }

  /**
   * Calculer la progression du niveau
   */
  /**
   * ✅ CORRIGÉ : Calculer la progression du niveau
   */
  calculateLevelProgress(): number {
    const profile = this.userProfile();
    if (!profile?.user?.xp) return 0;

    const xp = profile.user.xp;
    const currentLevel = Math.floor(xp / LEVEL_CONFIG.XP_PER_LEVEL) + 1;
    const xpAtLevelStart = (currentLevel - 1) * LEVEL_CONFIG.XP_PER_LEVEL;
    const xpInCurrentLevel = xp - xpAtLevelStart;

    const progress = (xpInCurrentLevel / LEVEL_CONFIG.XP_PER_LEVEL) * 100;
    return Math.round(Math.min(progress, 100));
  }

  /**
   * ✅ NOUVEAU : Calculer le niveau actuel
   */
  getCalculatedLevel(): number {
    const profile = this.userProfile();
    if (!profile?.user?.xp) return 1;
    return Math.floor(profile.user.xp / LEVEL_CONFIG.XP_PER_LEVEL) + 1;
  }

  /**
   * ✅ NOUVEAU : Calculer le seuil XP du prochain niveau
   */
  getNextLevelThreshold(): number {
    return this.getCalculatedLevel() * LEVEL_CONFIG.XP_PER_LEVEL;
  }
}
