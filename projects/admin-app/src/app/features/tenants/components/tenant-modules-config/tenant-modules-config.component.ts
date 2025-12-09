// ================================================================
// TENANT MODULES CONFIG COMPONENT - Gestion des modules
// projects/admin-app/src/app/features/tenants/components/tenant-modules-config/tenant-modules-config.component.ts
// ================================================================

import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDividerModule } from '@angular/material/divider';

// Service
import {
  TenantAdminService,
  TenantFull,
  TenantModule,
  VALID_MODULE_TYPES
} from '@services/tenant/tenant-admin.service';

@Component({
  selector: 'admin-tenant-modules-config',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatSlideToggleModule,
    MatInputModule,
    MatFormFieldModule,
    MatSnackBarModule,
    MatDividerModule
  ],
  template: `
    <div class="modules-config-container">

      <!-- Header -->
      <header class="config-header">
        <div class="header-left">
          <button mat-icon-button (click)="goBack()" matTooltip="Retour">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <div class="header-info">
            <h1>Configuration des modules</h1>
            <p>{{ tenant()?.name || 'Chargement...' }}</p>
          </div>
        </div>
        <div class="header-actions">
          <div class="stats-summary">
            <span class="stat">
              <mat-icon>check_circle</mat-icon>
              {{ enabledCount() }} / {{ totalModules() }} actifs
            </span>
          </div>
          <button mat-raised-button color="primary" (click)="saveAll()" [disabled]="isSaving()">
            @if (isSaving()) {
              <mat-spinner diameter="20"></mat-spinner>
            } @else {
              <mat-icon>save</mat-icon>
            }
            Enregistrer tout
          </button>
        </div>
      </header>

      <!-- Loading -->
      @if (isLoading()) {
        <div class="loading-state">
          <mat-spinner diameter="48"></mat-spinner>
          <p>Chargement des modules...</p>
        </div>
      }

      @if (!isLoading()) {
        <!-- Quick Actions -->
        <section class="quick-actions">
          <button mat-stroked-button (click)="enableAll()">
            <mat-icon>check_box</mat-icon>
            Tout activer
          </button>
          <button mat-stroked-button (click)="disableAll()">
            <mat-icon>check_box_outline_blank</mat-icon>
            Tout désactiver
          </button>
          <button mat-stroked-button (click)="resetRewards()">
            <mat-icon>refresh</mat-icon>
            Réinitialiser récompenses
          </button>
        </section>

        <!-- Modules Grid -->
        <section class="modules-grid">
          @for (module of modules(); track module.module_type) {
            <div class="module-card" [class.enabled]="module.is_enabled" [class.disabled]="!module.is_enabled">

              <!-- Module Header -->
              <div class="module-header">
                <div class="module-icon" [style.background]="getModuleGradient(module.module_type)">
                  <mat-icon>{{ getModuleInfo(module.module_type).icon }}</mat-icon>
                </div>
                <div class="module-toggle">
                  <mat-slide-toggle
                    [(ngModel)]="module.is_enabled"
                    (change)="onModuleToggle(module)"
                    color="primary">
                  </mat-slide-toggle>
                </div>
              </div>

              <!-- Module Info -->
              <div class="module-info">
                <h3>{{ getModuleInfo(module.module_type).label }}</h3>
                <p>{{ getModuleInfo(module.module_type).description }}</p>
              </div>

              <!-- Rewards Config -->
              @if (module.is_enabled) {
                <div class="rewards-config" @fadeIn>
                  <div class="reward-field">
                    <label>
                      <mat-icon>monetization_on</mat-icon>
                      Points
                    </label>
                    <div class="input-with-suffix">
                      <input type="number" [(ngModel)]="module.default_points_reward"
                             min="0" max="10000" step="5"
                             (change)="markAsChanged(module)">
                      <span class="suffix">pts</span>
                    </div>
                  </div>

                  <div class="reward-field">
                    <label>
                      <mat-icon>stars</mat-icon>
                      XP
                    </label>
                    <div class="input-with-suffix">
                      <input type="number" [(ngModel)]="module.default_xp_reward"
                             min="0" max="1000" step="5"
                             (change)="markAsChanged(module)">
                      <span class="suffix">XP</span>
                    </div>
                  </div>
                </div>

                <!-- Preset Buttons -->
                <div class="reward-presets">
                  <button class="preset-btn" (click)="applyRewardPreset(module, 'low')" matTooltip="Faible">
                    <span>10/5</span>
                  </button>
                  <button class="preset-btn" (click)="applyRewardPreset(module, 'medium')" matTooltip="Moyen">
                    <span>50/25</span>
                  </button>
                  <button class="preset-btn" (click)="applyRewardPreset(module, 'high')" matTooltip="Élevé">
                    <span>100/50</span>
                  </button>
                  <button class="preset-btn" (click)="applyRewardPreset(module, 'premium')" matTooltip="Premium">
                    <span>200/100</span>
                  </button>
                </div>
              }

              <!-- Disabled Overlay -->
              @if (!module.is_enabled) {
                <div class="disabled-overlay">
                  <mat-icon>visibility_off</mat-icon>
                  <span>Module désactivé</span>
                </div>
              }

            </div>
          }
        </section>

        <!-- Summary Card -->
        <section class="summary-card">
          <h3>
            <mat-icon>summarize</mat-icon>
            Résumé de la configuration
          </h3>

          <div class="summary-grid">
            <div class="summary-item">
              <span class="summary-label">Modules actifs</span>
              <span class="summary-value">{{ enabledCount() }} / {{ totalModules() }}</span>
            </div>
            <div class="summary-item">
              <span class="summary-label">Total points distribués</span>
              <span class="summary-value">{{ totalPoints() }} pts/action</span>
            </div>
            <div class="summary-item">
              <span class="summary-label">Total XP distribués</span>
              <span class="summary-value">{{ totalXP() }} XP/action</span>
            </div>
          </div>

          <mat-divider></mat-divider>

          <div class="active-modules-list">
            <h4>Modules activés</h4>
            <div class="modules-chips">
              @for (module of enabledModules(); track module.module_type) {
                <div class="module-chip">
                  <mat-icon>{{ getModuleInfo(module.module_type).icon }}</mat-icon>
                  <span>{{ getModuleInfo(module.module_type).label }}</span>
                  <span class="chip-reward">{{ module.default_points_reward }}pts</span>
                </div>
              }
              @if (enabledModules().length === 0) {
                <p class="no-modules">Aucun module activé</p>
              }
            </div>
          </div>
        </section>
      }

    </div>
  `,
  styleUrls: ['./tenant-modules-config.component.scss']
})
export class TenantModulesConfigComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private tenantService = inject(TenantAdminService);

  // State
  tenant = signal<TenantFull | null>(null);
  modules = signal<TenantModule[]>([]);
  isLoading = signal(true);
  isSaving = signal(false);
  tenantId = signal<number>(0);
  changedModules = new Set<string>();

  // Computed
  totalModules = computed(() => this.modules().length);
  enabledCount = computed(() => this.modules().filter(m => m.is_enabled).length);
  enabledModules = computed(() => this.modules().filter(m => m.is_enabled));
  totalPoints = computed(() =>
    this.enabledModules().reduce((sum, m) => sum + m.default_points_reward, 0)
  );
  totalXP = computed(() =>
    this.enabledModules().reduce((sum, m) => sum + m.default_xp_reward, 0)
  );

  // Module info map
  private moduleInfoMap: Record<string, { label: string; icon: string; description: string; gradient: string }> = {
    survey: {
      label: 'Sondages',
      icon: 'poll',
      description: 'Participation aux enquêtes et sondages',
      gradient: 'linear-gradient(135deg, #f97316, #ea580c)'
    },
    quiz: {
      label: 'Quiz',
      icon: 'quiz',
      description: 'Quiz interactifs avec questions/réponses',
      gradient: 'linear-gradient(135deg, #3b82f6, #2563eb)'
    },
    vote: {
      label: 'Votes',
      icon: 'how_to_vote',
      description: 'Votes rapides et sondages express',
      gradient: 'linear-gradient(135deg, #8b5cf6, #7c3aed)'
    },
    debate: {
      label: 'Débats',
      icon: 'forum',
      description: 'Discussions et échanges d\'opinions',
      gradient: 'linear-gradient(135deg, #ec4899, #db2777)'
    },
    activity: {
      label: 'Activités',
      icon: 'sports_esports',
      description: 'Activités ludiques et challenges',
      gradient: 'linear-gradient(135deg, #10b981, #059669)'
    },
    news: {
      label: 'Actualités',
      icon: 'newspaper',
      description: 'Articles et contenus informatifs',
      gradient: 'linear-gradient(135deg, #06b6d4, #0891b2)'
    },
    analysis: {
      label: 'Analyses',
      icon: 'analytics',
      description: 'Consultation des résultats d\'analyses',
      gradient: 'linear-gradient(135deg, #f59e0b, #d97706)'
    },
    badges: {
      label: 'Badges',
      icon: 'military_tech',
      description: 'Système de badges et récompenses',
      gradient: 'linear-gradient(135deg, #eab308, #ca8a04)'
    },
    payments: {
      label: 'Paiements',
      icon: 'payments',
      description: 'Retrait des gains et transactions',
      gradient: 'linear-gradient(135deg, #14b8a6, #0d9488)'
    }
  };

  ngOnInit(): void {
    const id = this.route.snapshot.params['id'];
    if (id) {
      this.tenantId.set(+id);
      this.loadData(+id);
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadData(id: number): void {
    this.tenantService.getById(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (tenant) => {
          this.tenant.set(tenant);
          this.modules.set(tenant.modules || []);
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Erreur:', error);
          this.showNotification('Tenant non trouvé', 'error');
          this.router.navigate(['/tenants']);
        }
      });
  }

  getModuleInfo(moduleType: string) {
    return this.moduleInfoMap[moduleType] || {
      label: moduleType,
      icon: 'extension',
      description: '',
      gradient: 'linear-gradient(135deg, #6b7280, #4b5563)'
    };
  }

  getModuleGradient(moduleType: string): string {
    return this.moduleInfoMap[moduleType]?.gradient || 'linear-gradient(135deg, #6b7280, #4b5563)';
  }

  onModuleToggle(module: TenantModule): void {
    this.markAsChanged(module);
  }

  markAsChanged(module: TenantModule): void {
    this.changedModules.add(module.module_type);
  }

  applyRewardPreset(module: TenantModule, preset: 'low' | 'medium' | 'high' | 'premium'): void {
    const presets = {
      low: { points: 10, xp: 5 },
      medium: { points: 50, xp: 25 },
      high: { points: 100, xp: 50 },
      premium: { points: 200, xp: 100 }
    };

    module.default_points_reward = presets[preset].points;
    module.default_xp_reward = presets[preset].xp;
    this.markAsChanged(module);
  }

  enableAll(): void {
    this.modules().forEach(m => {
      m.is_enabled = true;
      this.changedModules.add(m.module_type);
    });
    this.modules.set([...this.modules()]);
  }

  disableAll(): void {
    this.modules().forEach(m => {
      m.is_enabled = false;
      this.changedModules.add(m.module_type);
    });
    this.modules.set([...this.modules()]);
  }

  resetRewards(): void {
    this.modules().forEach(m => {
      m.default_points_reward = 50;
      m.default_xp_reward = 25;
      this.changedModules.add(m.module_type);
    });
    this.modules.set([...this.modules()]);
    this.showNotification('Récompenses réinitialisées', 'info');
  }

  saveAll(): void {
    this.isSaving.set(true);

    const modulesData = this.modules().map(m => ({
      module_type: m.module_type,
      is_enabled: m.is_enabled,
      default_points_reward: m.default_points_reward,
      default_xp_reward: m.default_xp_reward
    }));

    this.tenantService.updateModules(this.tenantId(), modulesData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.changedModules.clear();
          this.showNotification('Configuration enregistrée', 'success');
        },
        error: (error) => {
          this.isSaving.set(false);
          this.showNotification(error.error?.message || 'Erreur', 'error');
        }
      });
  }

  goBack(): void {
    this.router.navigate(['/tenants', this.tenantId()]);
  }

  private showNotification(message: string, type: 'success' | 'error' | 'info'): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 4000,
      panelClass: [`${type}-snackbar`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }
}
