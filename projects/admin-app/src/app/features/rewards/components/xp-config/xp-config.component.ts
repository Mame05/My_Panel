// ================================================================
// XP CONFIG COMPONENT - CONNECTÉ AUX VRAIS ENDPOINTS
// projects/admin-app/src/app/features/rewards/components/xp-config/xp-config.component.ts
// ================================================================

import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { MatCardModule } from '@angular/material/card';
import { MatSliderModule } from '@angular/material/slider';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { RewardsAdminService } from '../../services/rewards-admin.service';
import {MatRippleModule} from '@angular/material/core';

interface XpConfig {
  key: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  icon: string;
  description: string;
}

interface XpCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  gradient: string;
  configs: XpConfig[];
}

@Component({
  selector: 'app-xp-config',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTabsModule,
    MatCardModule,
    MatSliderModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDividerModule,
    MatRippleModule
  ],
  templateUrl: './xp-config.component.html',
  styleUrls: ['./xp-config.component.scss']
})
export class XpConfigComponent implements OnInit {
  loading = signal(false);
  saving = signal(false);
  hasChanges = signal(false);

  // Catégories XP
  xpCategories = signal<XpCategory[]>([
    {
      id: 'surveys',
      name: 'Sondages',
      icon: 'poll',
      color: '#3b82f6',
      gradient: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
      configs: [
        {
          key: 'XP_SURVEY_PARTICIPATION',
          label: 'XP de base',
          value: 10,
          min: 0,
          max: 100,
          step: 1,
          icon: 'star',
          description: 'XP attribué pour chaque sondage complété'
        },
        {
          key: 'XP_SURVEY_QUALITY_MULTIPLIER',
          label: 'Multiplicateur qualité',
          value: 1.5,
          min: 1,
          max: 3,
          step: 0.1,
          icon: 'workspace_premium',
          description: 'Multiplicateur si réponses de qualité'
        },
        {
          key: 'XP_SURVEY_SPEED_BONUS',
          label: 'Bonus rapidité',
          value: 5,
          min: 0,
          max: 50,
          step: 1,
          icon: 'speed',
          description: 'Bonus si complété rapidement'
        },
        {
          key: 'XP_SURVEY_STREAK_BONUS',
          label: 'Bonus série',
          value: 10,
          min: 0,
          max: 50,
          step: 5,
          icon: 'local_fire_department',
          description: 'Bonus pour plusieurs sondages consécutifs'
        }
      ]
    },
    {
      id: 'social',
      name: 'Actions Sociales',
      icon: 'people',
      color: '#ec4899',
      gradient: 'linear-gradient(135deg, #ec4899 0%, #db2777 100%)',
      configs: [
        {
          key: 'XP_COMMENT',
          label: 'Commentaire',
          value: 2,
          min: 0,
          max: 20,
          step: 1,
          icon: 'comment',
          description: 'XP pour poster un commentaire'
        },
        {
          key: 'XP_LIKE',
          label: 'Like',
          value: 1,
          min: 0,
          max: 10,
          step: 1,
          icon: 'thumb_up',
          description: 'XP pour liker du contenu'
        },
        {
          key: 'XP_SHARE',
          label: 'Partage',
          value: 3,
          min: 0,
          max: 20,
          step: 1,
          icon: 'share',
          description: 'XP pour partager du contenu'
        },
        {
          key: 'XP_REPLY',
          label: 'Réponse commentaire',
          value: 2,
          min: 0,
          max: 20,
          step: 1,
          icon: 'reply',
          description: 'XP pour répondre à un commentaire'
        }
      ]
    },
    {
      id: 'engagement',
      name: 'Engagement',
      icon: 'emoji_events',
      color: '#10b981',
      gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      configs: [
        {
          key: 'XP_DAILY_LOGIN',
          label: 'Connexion quotidienne',
          value: 2,
          min: 0,
          max: 20,
          step: 1,
          icon: 'login',
          description: 'XP pour se connecter chaque jour'
        },
        {
          key: 'XP_STREAK_BONUS',
          label: 'Bonus streak',
          value: 5,
          min: 0,
          max: 50,
          step: 5,
          icon: 'local_fire_department',
          description: 'Bonus par jour consécutif'
        },
        {
          key: 'XP_PROFILE_COMPLETE',
          label: 'Complétion profil',
          value: 20,
          min: 0,
          max: 100,
          step: 5,
          icon: 'account_circle',
          description: 'XP pour compléter son profil'
        },
        {
          key: 'XP_VERIFICATION',
          label: 'Vérification compte',
          value: 50,
          min: 0,
          max: 200,
          step: 10,
          icon: 'verified',
          description: 'XP pour vérifier son compte'
        }
      ]
    },
    {
      id: 'referral',
      name: 'Parrainage',
      icon: 'group_add',
      color: '#f97316',
      gradient: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
      configs: [
        {
          key: 'XP_REFERRAL',
          label: 'XP parrain',
          value: 30,
          min: 0,
          max: 200,
          step: 5,
          icon: 'card_giftcard',
          description: 'XP pour parrainer un utilisateur'
        },
        {
          key: 'XP_REFERRAL_NEW_USER',
          label: 'XP filleul',
          value: 20,
          min: 0,
          max: 100,
          step: 5,
          icon: 'person_add',
          description: 'XP de bienvenue pour le filleul'
        },
        {
          key: 'XP_REFERRAL_MILESTONE',
          label: 'Palier parrainage',
          value: 100,
          min: 0,
          max: 500,
          step: 50,
          icon: 'military_tech',
          description: 'Bonus tous les 10 parrainages'
        }
      ]
    },
    {
      id: 'special',
      name: 'Événements Spéciaux',
      icon: 'celebration',
      color: '#8b5cf6',
      gradient: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
      configs: [
        {
          key: 'XP_BIRTHDAY_BONUS',
          label: 'Anniversaire',
          value: 50,
          min: 0,
          max: 200,
          step: 10,
          icon: 'cake',
          description: 'Bonus XP pour anniversaire'
        },
        {
          key: 'XP_EVENT_PARTICIPATION',
          label: 'Participation événement',
          value: 25,
          min: 0,
          max: 100,
          step: 5,
          icon: 'event',
          description: 'XP pour participer à un événement'
        },
        {
          key: 'XP_ACHIEVEMENT',
          label: 'Accomplissement',
          value: 40,
          min: 0,
          max: 200,
          step: 10,
          icon: 'emoji_events',
          description: 'XP pour débloquer un accomplissement'
        }
      ]
    }
  ]);

  // Stats calculées
  stats = computed(() => {
    const categories = this.xpCategories();
    let totalConfigs = 0;
    let dailyEstimate = 0;

    categories.forEach(cat => {
      totalConfigs += cat.configs.length;

      // Estimation XP quotidien
      if (cat.id === 'surveys') {
        const baseXp = cat.configs.find(c => c.key === 'XP_SURVEY_PARTICIPATION')?.value || 0;
        dailyEstimate += baseXp * 3; // 3 sondages/jour
      }
      if (cat.id === 'engagement') {
        const dailyLogin = cat.configs.find(c => c.key === 'XP_DAILY_LOGIN')?.value || 0;
        dailyEstimate += dailyLogin;
      }
      if (cat.id === 'social') {
        const comments = cat.configs.find(c => c.key === 'XP_COMMENT')?.value || 0;
        const likes = cat.configs.find(c => c.key === 'XP_LIKE')?.value || 0;
        dailyEstimate += (comments * 2) + (likes * 5); // 2 comments, 5 likes/jour
      }
    });

    return {
      totalConfigs,
      dailyEstimate
    };
  });

  constructor(
    private rewardsService: RewardsAdminService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadConfig();
  }

  /**
   * 📋 Charger la configuration depuis le backend
   */
  private loadConfig(): void {
    this.loading.set(true);

    this.rewardsService.getXpConfig().subscribe({
      next: (config: Record<string, number>) => {
        // Appliquer les valeurs récupérées
        const categories = this.xpCategories();
        categories.forEach(category => {
          category.configs.forEach(configItem => {
            if (config[configItem.key] !== undefined) {
              configItem.value = config[configItem.key];
            }
          });
        });
        this.xpCategories.set([...categories]);
        this.hasChanges.set(false);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Erreur chargement config:', error);
        this.snackBar.open('Erreur lors du chargement de la configuration', 'Fermer', {
          duration: 4000
        });
        this.loading.set(false);
      }
    });
  }

  /**
   * 💾 Enregistrer toutes les configurations
   */
  saveAll(): void {
    this.saving.set(true);

    // Construire l'objet config à envoyer
    const configToSave: Record<string, number> = {};
    this.xpCategories().forEach(category => {
      category.configs.forEach(config => {
        configToSave[config.key] = config.value;
      });
    });

    this.rewardsService.updateXpConfig(configToSave).subscribe({
      next: (response) => {
        this.hasChanges.set(false);
        this.saving.set(false);
        this.snackBar.open(
          `✅ Configuration enregistrée avec succès (${response.updated} valeurs)`,
          'Fermer',
          { duration: 3000 }
        );

        // Recharger pour s'assurer que tout est synchronisé
        this.loadConfig();
      },
      error: (error) => {
        console.error('Erreur sauvegarde:', error);
        this.saving.set(false);
        this.snackBar.open('❌ Erreur lors de l\'enregistrement', 'Fermer', {
          duration: 4000
        });
      }
    });
  }

  /**
   * 🔄 Réinitialiser toutes les configurations
   */
  resetAll(): void {
    if (!confirm('Êtes-vous sûr de vouloir réinitialiser toutes les valeurs aux défauts ?')) {
      return;
    }

    this.saving.set(true);

    this.rewardsService.resetXpConfig().subscribe({
      next: (response) => {
        this.saving.set(false);
        this.snackBar.open(
          `🔄 Configuration réinitialisée (${response.reset} valeurs)`,
          'Fermer',
          { duration: 3000 }
        );
        this.loadConfig();
      },
      error: (error) => {
        console.error('Erreur reset:', error);
        this.saving.set(false);
        this.snackBar.open('❌ Erreur lors de la réinitialisation', 'Fermer', {
          duration: 4000
        });
      }
    });
  }

  /**
   * 🔄 Réinitialiser une catégorie
   */
  resetCategory(categoryId: string): void {
    const category = this.xpCategories().find(c => c.id === categoryId);
    if (!category) return;

    if (!confirm(`Réinitialiser toutes les valeurs de "${category.name}" ?`)) {
      return;
    }

    // Pour l'instant, on utilise les valeurs par défaut hardcodées
    // Dans une version avancée, on pourrait avoir un endpoint dédié
    const defaultValues: Record<string, number> = {
      'XP_SURVEY_PARTICIPATION': 10,
      'XP_DAILY_LOGIN': 2,
      'XP_COMMENT': 2,
      'XP_LIKE': 1,
      'XP_REFERRAL': 30,
      // Etc. pour les autres
    };

    const categories = this.xpCategories();
    const targetCategory = categories.find(c => c.id === categoryId);
    if (targetCategory) {
      targetCategory.configs.forEach(config => {
        if (defaultValues[config.key] !== undefined) {
          config.value = defaultValues[config.key];
        }
      });
      this.xpCategories.set([...categories]);
      this.hasChanges.set(true);
    }
  }

  /**
   * 🎨 Formatage de la valeur pour affichage
   */
  formatValue(value: number, step: number): string {
    return step < 1 ? value.toFixed(1) : value.toString();
  }

  /**
   * 🔄 Détection changements
   */
  onValueChange(): void {
    this.hasChanges.set(true);
  }

  /**
   * 📤 Exporter la configuration
   */
  exportConfig(): void {
    const config: Record<string, number> = {};
    this.xpCategories().forEach(category => {
      category.configs.forEach(item => {
        config[item.key] = item.value;
      });
    });

    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xp-config-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);

    this.snackBar.open('✅ Configuration exportée', 'Fermer', { duration: 2000 });
  }


  /**
   * 🔧 Helper methods pour accès sécurisé aux valeurs XP
   */
  getCategoryConfigValue(categoryIndex: number, configIndex: number): number {
    const category = this.xpCategories()[categoryIndex];
    if (!category || !category.configs || !category.configs[configIndex]) {
      return 0;
    }
    return category.configs[configIndex].value ?? 0;
  }

  getSurveyXp(): number {
    return this.getCategoryConfigValue(0, 0);
  }

  getDailyLoginXp(): number {
    return this.getCategoryConfigValue(2, 0);
  }

  getStreakBonusXp(): number {
    return this.getCategoryConfigValue(2, 1);
  }

  getCommentXp(): number {
    return this.getCategoryConfigValue(1, 0);
  }

  getLikeXp(): number {
    return this.getCategoryConfigValue(1, 1);
  }

  getReferralXp(): number {
    return this.getCategoryConfigValue(3, 0);
  }

  getDailyTotalXp(): number {
    return (
      (this.getSurveyXp() * 3) +
      this.getDailyLoginXp() +
      (this.getCommentXp() * 2) +
      (this.getLikeXp() * 5)
    );
  }



}
