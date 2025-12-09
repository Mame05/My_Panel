// ================================================================
// TENANT DETAIL COMPONENT - Vue détaillée avec onglets
// projects/admin-app/src/app/features/tenants/tenant-detail/tenant-detail.component.ts
// ================================================================

import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Subject, takeUntil, switchMap } from 'rxjs';

// Material Imports
import { MatTabsModule } from '@angular/material/tabs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatMenuModule } from '@angular/material/menu';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatListModule } from '@angular/material/list';
import { MatBadgeModule } from '@angular/material/badge';

// Service
import {
  TenantAdminService,
  TenantFull,
  TenantStats,
  TenantModule,
  TenantMenuItem
} from '@services/tenant/tenant-admin.service';

@Component({
  selector: 'admin-tenant-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    MatTabsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatChipsModule,
    MatDividerModule,
    MatSnackBarModule,
    MatMenuModule,
    MatSlideToggleModule,
    MatProgressBarModule,
    MatListModule,
    MatBadgeModule
  ],
  template: `
    <div class="tenant-detail-container">

      <!-- Loading -->
      @if (isLoading()) {
        <div class="loading-state">
          <mat-spinner diameter="48"></mat-spinner>
          <p>Chargement du tenant...</p>
        </div>
      }

      @if (tenant()) {
        <!-- Header -->
        <header class="detail-header">
          <div class="header-left">
            <button mat-icon-button (click)="goBack()" matTooltip="Retour">
              <mat-icon>arrow_back</mat-icon>
            </button>

            <div class="tenant-identity">
              <div class="tenant-avatar" [style.background]="getThemeGradient()">
                @if (tenant()?.theme?.logo_url) {
                  <img [src]="tenant()!.theme!.logo_url" [alt]="tenant()!.name">
                } @else {
                  <span>{{ getTenantInitials() }}</span>
                }
                @if (tenant()?.is_master) {
                  <div class="master-badge">
                    <mat-icon>star</mat-icon>
                  </div>
                }
              </div>

              <div class="tenant-info">
                <h1>{{ tenant()?.name }}</h1>
                <div class="tenant-meta">
                  <span class="tenant-code">{{ tenant()?.code }}</span>
                  <span class="status-badge" [class]="tenantService.getStatusBadge(tenant()!.status).class">
                    {{ tenantService.getStatusBadge(tenant()!.status).label }}
                  </span>
                  <span class="type-badge">{{ tenantService.getTypeBadge(tenant()!.type).label }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="header-actions">
            <button mat-stroked-button (click)="refreshData()">
              <mat-icon>refresh</mat-icon>
              Actualiser
            </button>
            <button mat-raised-button color="primary" (click)="editTenant()">
              <mat-icon>edit</mat-icon>
              Modifier
            </button>
            <button mat-icon-button [matMenuTriggerFor]="moreMenu">
              <mat-icon>more_vert</mat-icon>
            </button>

            <mat-menu #moreMenu="matMenu">
              <button mat-menu-item (click)="duplicateTenant()">
                <mat-icon>content_copy</mat-icon>
                <span>Dupliquer</span>
              </button>
              @if (!tenant()?.is_master) {
                <button mat-menu-item class="delete-item" (click)="deleteTenant()">
                  <mat-icon>delete</mat-icon>
                  <span>Supprimer</span>
                </button>
              }
            </mat-menu>
          </div>
        </header>

        <!-- Quick Stats -->
        <section class="quick-stats">
          <div class="stat-card">
            <mat-icon>people</mat-icon>
            <div class="stat-info">
              <span class="stat-value">{{ formatNumber(stats()?.panelists?.total || 0) }}</span>
              <span class="stat-label">Panélistes</span>
            </div>
          </div>
          <div class="stat-card">
            <mat-icon>poll</mat-icon>
            <div class="stat-info">
              <span class="stat-value">{{ formatNumber(stats()?.content?.surveys || 0) }}</span>
              <span class="stat-label">Sondages</span>
            </div>
          </div>
          <div class="stat-card">
            <mat-icon>extension</mat-icon>
            <div class="stat-info">
              <span class="stat-value">{{ enabledModulesCount() }}</span>
              <span class="stat-label">Modules actifs</span>
            </div>
          </div>
          <div class="stat-card">
            <mat-icon>trending_up</mat-icon>
            <div class="stat-info">
              <span class="stat-value">{{ formatNumber(stats()?.engagement?.total_xp || 0) }}</span>
              <span class="stat-label">XP total</span>
            </div>
          </div>
        </section>

        <!-- Tabs -->
        <mat-tab-group class="detail-tabs" animationDuration="200ms">

          <!-- Tab: Informations -->
          <mat-tab label="Informations">
            <ng-template mat-tab-label>
              <mat-icon>info</mat-icon>
              <span>Informations</span>
            </ng-template>

            <div class="tab-content">
              <div class="info-grid">
                <!-- Informations générales -->
                <div class="info-card">
                  <h3><mat-icon>business</mat-icon> Informations générales</h3>
                  <div class="info-list">
                    <div class="info-item">
                      <span class="label">Code</span>
                      <span class="value code">{{ tenant()?.code }}</span>
                    </div>
                    <div class="info-item">
                      <span class="label">Type</span>
                      <span class="value">{{ tenantService.getTypeBadge(tenant()!.type).label }}</span>
                    </div>
                    <div class="info-item">
                      <span class="label">Domaine</span>
                      <span class="value">{{ tenant()?.domain || 'Non défini' }}</span>
                    </div>
                    <div class="info-item">
                      <span class="label">Domaine personnalisé</span>
                      <span class="value">{{ tenant()?.custom_domain || 'Non défini' }}</span>
                    </div>
                    <div class="info-item">
                      <span class="label">Créé le</span>
                      <span class="value">{{ formatDate(tenant()?.created_at || '') }}</span>
                    </div>
                  </div>
                </div>

                <!-- Limites -->
                <div class="info-card">
                  <h3><mat-icon>tune</mat-icon> Limites</h3>
                  <div class="info-list">
                    <div class="info-item with-progress">
                      <div class="label-row">
                        <span class="label">Panélistes</span>
                        <span class="value">{{ stats()?.panelists?.total || 0 }} / {{ tenant()?.max_panelists }}</span>
                      </div>
                      <mat-progress-bar
                        mode="determinate"
                        [value]="getPanelistsUsage()">
                      </mat-progress-bar>
                    </div>
                    <div class="info-item">
                      <span class="label">Max Sondages</span>
                      <span class="value">{{ formatNumber(tenant()?.max_surveys || 0) }}</span>
                    </div>
                    <div class="info-item">
                      <span class="label">Max Admins</span>
                      <span class="value">{{ tenant()?.max_admins }}</span>
                    </div>
                  </div>
                </div>

                <!-- Settings rapides -->
                <div class="info-card">
                  <h3><mat-icon>settings</mat-icon> Configuration</h3>
                  <div class="info-list">
                    <div class="info-item">
                      <span class="label">Langue par défaut</span>
                      <span class="value">{{ tenant()?.settings?.default_language?.toUpperCase() || 'FR' }}</span>
                    </div>
                    <div class="info-item">
                      <span class="label">Système de récompenses</span>
                      <span class="value">{{ getRewardSystemLabel() }}</span>
                    </div>
                    <div class="info-item">
                      <span class="label">Mode inscription</span>
                      <span class="value">{{ getRegistrationModeLabel() }}</span>
                    </div>
                    <div class="info-item">
                      <span class="label">Récompense sondage</span>
                      <span class="value">{{ tenant()?.settings?.default_survey_reward || 50 }} points</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </mat-tab>

          <!-- Tab: Thème -->
          <mat-tab label="Thème">
            <ng-template mat-tab-label>
              <mat-icon>palette</mat-icon>
              <span>Thème</span>
            </ng-template>

            <div class="tab-content">
              <div class="theme-section">
                <div class="theme-header">
                  <h3>Personnalisation visuelle</h3>
                  <button mat-raised-button color="primary" (click)="editTheme()">
                    <mat-icon>edit</mat-icon>
                    Modifier le thème
                  </button>
                </div>

                <!-- Couleurs -->
                <div class="colors-grid">
                  <div class="color-item">
                    <div class="color-preview" [style.background]="tenant()?.theme?.primary_color || '#f97316'"></div>
                    <span class="color-label">Primaire</span>
                    <span class="color-value">{{ tenant()?.theme?.primary_color || '#f97316' }}</span>
                  </div>
                  <div class="color-item">
                    <div class="color-preview" [style.background]="tenant()?.theme?.secondary_color || '#ea580c'"></div>
                    <span class="color-label">Secondaire</span>
                    <span class="color-value">{{ tenant()?.theme?.secondary_color || '#ea580c' }}</span>
                  </div>
                  <div class="color-item">
                    <div class="color-preview" [style.background]="tenant()?.theme?.accent_color || '#10b981'"></div>
                    <span class="color-label">Accent</span>
                    <span class="color-value">{{ tenant()?.theme?.accent_color || '#10b981' }}</span>
                  </div>
                  <div class="color-item">
                    <div class="color-preview" [style.background]="tenant()?.theme?.success_color || '#10b981'"></div>
                    <span class="color-label">Succès</span>
                    <span class="color-value">{{ tenant()?.theme?.success_color || '#10b981' }}</span>
                  </div>
                  <div class="color-item">
                    <div class="color-preview" [style.background]="tenant()?.theme?.warning_color || '#f59e0b'"></div>
                    <span class="color-label">Warning</span>
                    <span class="color-value">{{ tenant()?.theme?.warning_color || '#f59e0b' }}</span>
                  </div>
                  <div class="color-item">
                    <div class="color-preview" [style.background]="tenant()?.theme?.error_color || '#ef4444'"></div>
                    <span class="color-label">Erreur</span>
                    <span class="color-value">{{ tenant()?.theme?.error_color || '#ef4444' }}</span>
                  </div>
                </div>

                <!-- Logo preview -->
                @if (tenant()?.theme?.logo_url) {
                  <div class="logo-preview">
                    <h4>Logo</h4>
                    <img [src]="tenant()!.theme!.logo_url" alt="Logo">
                  </div>
                }

                <!-- Autres paramètres -->
                <div class="theme-params">
                  <div class="param-item">
                    <span class="param-label">Police</span>
                    <span class="param-value">{{ tenant()?.theme?.font_family || 'Inter' }}</span>
                  </div>
                  <div class="param-item">
                    <span class="param-label">Border radius</span>
                    <span class="param-value">{{ tenant()?.theme?.border_radius || 'lg' }}</span>
                  </div>
                  <div class="param-item">
                    <span class="param-label">Pack d'icônes</span>
                    <span class="param-value">{{ tenant()?.theme?.icon_pack || 'material' }}</span>
                  </div>
                  <div class="param-item">
                    <span class="param-label">Mode sombre</span>
                    <span class="param-value">{{ tenant()?.theme?.dark_mode_enabled ? 'Activé' : 'Désactivé' }}</span>
                  </div>
                </div>
              </div>
            </div>
          </mat-tab>

          <!-- Tab: Modules -->
          <mat-tab label="Modules">
            <ng-template mat-tab-label>
              <mat-icon>extension</mat-icon>
              <span>Modules</span>
              <span class="tab-badge">{{ enabledModulesCount() }}</span>
            </ng-template>

            <div class="tab-content">
              <div class="modules-section">
                <div class="modules-header">
                  <h3>Modules activés</h3>
                  <button mat-raised-button color="primary" (click)="editModules()">
                    <mat-icon>settings</mat-icon>
                    Configurer
                  </button>
                </div>

                <div class="modules-grid">
                  @for (module of tenant()?.modules || []; track module.id) {
                    <div class="module-card" [class.disabled]="!module.is_enabled">
                      <div class="module-header">
                        <div class="module-icon" [class.enabled]="module.is_enabled">
                          <mat-icon>{{ tenantService.getModuleInfo(module.module_type).icon }}</mat-icon>
                        </div>
                        <mat-slide-toggle
                          [checked]="module.is_enabled"
                          (change)="toggleModule(module)"
                          color="primary">
                        </mat-slide-toggle>
                      </div>
                      <div class="module-info">
                        <span class="module-name">{{ tenantService.getModuleInfo(module.module_type).label }}</span>
                        <span class="module-desc">{{ tenantService.getModuleInfo(module.module_type).description }}</span>
                      </div>
                      @if (module.is_enabled) {
                        <div class="module-rewards">
                          <span class="reward">
                            <mat-icon>monetization_on</mat-icon>
                            {{ module.default_points_reward }} pts
                          </span>
                          <span class="reward">
                            <mat-icon>stars</mat-icon>
                            {{ module.default_xp_reward }} XP
                          </span>
                        </div>
                      }
                    </div>
                  }
                </div>
              </div>
            </div>
          </mat-tab>

          <!-- Tab: Navigation -->
          <mat-tab label="Navigation">
            <ng-template mat-tab-label>
              <mat-icon>menu</mat-icon>
              <span>Navigation</span>
            </ng-template>

            <div class="tab-content">
              <div class="navigation-section">
                <div class="navigation-header">
                  <h3>Configuration du menu</h3>
                  <button mat-raised-button color="primary" (click)="editNavigation()">
                    <mat-icon>edit</mat-icon>
                    Configurer
                  </button>
                </div>

                <!-- Menu items -->
                <div class="menu-items-list">
                  @for (item of tenant()?.navigation_config?.menu_items || []; track item.id) {
                    <div class="menu-item-card" [class.hidden]="!item.is_visible">
                      <div class="item-order">{{ item.sort_order }}</div>
                      <mat-icon>{{ item.icon_name }}</mat-icon>
                      <div class="item-info">
                        <span class="item-label">{{ item.label_fr }}</span>
                        <span class="item-route">{{ item.route }}</span>
                      </div>
                      @if (item.depends_on_module) {
                        <mat-chip>{{ item.depends_on_module }}</mat-chip>
                      }
                      <mat-icon class="visibility-icon" [class.hidden]="!item.is_visible">
                        {{ item.is_visible ? 'visibility' : 'visibility_off' }}
                      </mat-icon>
                    </div>
                  }
                </div>
              </div>
            </div>
          </mat-tab>

          <!-- Tab: Statistiques -->
          <mat-tab label="Statistiques">
            <ng-template mat-tab-label>
              <mat-icon>analytics</mat-icon>
              <span>Statistiques</span>
            </ng-template>

            <div class="tab-content">
              <div class="stats-section">
                <!-- Stats détaillées -->
                <div class="stats-grid">
                  <div class="stats-card">
                    <h4><mat-icon>people</mat-icon> Panélistes</h4>
                    <div class="stats-list">
                      <div class="stat-row">
                        <span>Total</span>
                        <span>{{ formatNumber(stats()?.panelists?.total || 0) }}</span>
                      </div>
                      <div class="stat-row">
                        <span>Actifs</span>
                        <span>{{ formatNumber(stats()?.panelists?.active || 0) }}</span>
                      </div>
                      <div class="stat-row highlight">
                        <span>Nouveaux (30j)</span>
                        <span>+{{ formatNumber(stats()?.panelists?.recent_signups || 0) }}</span>
                      </div>
                    </div>
                  </div>

                  <div class="stats-card">
                    <h4><mat-icon>content_paste</mat-icon> Contenu</h4>
                    <div class="stats-list">
                      <div class="stat-row">
                        <span>Sondages</span>
                        <span>{{ formatNumber(stats()?.content?.surveys || 0) }}</span>
                      </div>
                      <div class="stat-row">
                        <span>Activités</span>
                        <span>{{ formatNumber(stats()?.content?.activities || 0) }}</span>
                      </div>
                      <div class="stat-row">
                        <span>Articles</span>
                        <span>{{ formatNumber(stats()?.content?.news || 0) }}</span>
                      </div>
                    </div>
                  </div>

                  <div class="stats-card">
                    <h4><mat-icon>trending_up</mat-icon> Engagement</h4>
                    <div class="stats-list">
                      <div class="stat-row">
                        <span>XP total distribué</span>
                        <span>{{ formatNumber(stats()?.engagement?.total_xp || 0) }}</span>
                      </div>
                      <div class="stat-row">
                        <span>Points distribués</span>
                        <span>{{ formatNumber(stats()?.engagement?.total_points || 0) }}</span>
                      </div>
                      <div class="stat-row">
                        <span>XP moyen/user</span>
                        <span>{{ formatNumber(stats()?.engagement?.avg_xp || 0) }}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Distribution des niveaux -->
                @if (stats()?.level_distribution?.length) {
                  <div class="level-distribution">
                    <h4>Distribution des niveaux</h4>
                    <div class="levels-chart">
                      @for (level of stats()!.level_distribution; track level.level) {
                        <div class="level-bar">
                          <span class="level-label">Niv. {{ level.level }}</span>
                          <div class="bar-container">
                            <div class="bar" [style.width.%]="getLevelPercentage(level.count)"></div>
                          </div>
                          <span class="level-count">{{ level.count }}</span>
                        </div>
                      }
                    </div>
                  </div>
                }
              </div>
            </div>
          </mat-tab>

        </mat-tab-group>
      }

    </div>
  `,
  styleUrls: ['./tenant-detail.component.scss']
})
export class TenantDetailComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  protected tenantService = inject(TenantAdminService);

  // State
  tenant = signal<TenantFull | null>(null);
  stats = signal<TenantStats | null>(null);
  isLoading = signal(true);
  tenantId = signal<number>(0);

  // Computed
  enabledModulesCount = computed(() => {
    return this.tenant()?.modules?.filter(m => m.is_enabled).length || 0;
  });

  ngOnInit(): void {
    this.route.params
      .pipe(
        takeUntil(this.destroy$),
        switchMap(params => {
          const id = +params['id'];
          this.tenantId.set(id);
          this.isLoading.set(true);
          return this.tenantService.getById(id);
        })
      )
      .subscribe({
        next: (tenant) => {
          this.tenant.set(tenant);
          this.isLoading.set(false);
          this.loadStats();
        },
        error: (error) => {
          console.error('Erreur:', error);
          this.isLoading.set(false);
          this.showNotification('Tenant non trouvé', 'error');
          this.router.navigate(['/tenants']);
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadStats(): void {
    const id = this.tenantId();
    if (!id) return;

    this.tenantService.getTenantStats(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (stats) => this.stats.set(stats),
        error: (error) => console.error('Erreur stats:', error)
      });
  }

  // Actions
  goBack(): void {
    this.router.navigate(['/tenants']);
  }

  refreshData(): void {
    const id = this.tenantId();
    if (!id) return;

    this.isLoading.set(true);
    this.tenantService.getById(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (tenant) => {
          this.tenant.set(tenant);
          this.isLoading.set(false);
          this.loadStats();
          this.showNotification('Données actualisées', 'success');
        },
        error: () => this.isLoading.set(false)
      });
  }

  editTenant(): void {
    this.router.navigate(['/tenants', this.tenantId(), 'edit']);
  }

  editTheme(): void {
    this.router.navigate(['/tenants', this.tenantId(), 'theme']);
  }

  editModules(): void {
    this.router.navigate(['/tenants', this.tenantId(), 'modules']);
  }

  editNavigation(): void {
    this.router.navigate(['/tenants', this.tenantId(), 'navigation']);
  }

  async duplicateTenant(): Promise<void> {
    const t = this.tenant();
    if (!t) return;

    const newCode = prompt(`Nouveau code:`, `${t.code}_copy`);
    if (!newCode) return;

    const newName = prompt('Nouveau nom:', `${t.name} (copie)`);
    if (!newName) return;

    this.tenantService.duplicate(t.id, newCode, newName)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (newTenant) => {
          this.showNotification('Tenant dupliqué avec succès', 'success');
          this.router.navigate(['/tenants', newTenant.id]);
        },
        error: (error) => {
          this.showNotification(error.error?.message || 'Erreur', 'error');
        }
      });
  }

  async deleteTenant(): Promise<void> {
    const t = this.tenant();
    if (!t || t.is_master) return;

    if (!confirm(`Supprimer "${t.name}" ?`)) return;

    this.tenantService.delete(t.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.showNotification('Tenant supprimé', 'success');
          this.router.navigate(['/tenants']);
        },
        error: (error) => {
          this.showNotification(error.error?.message || 'Erreur', 'error');
        }
      });
  }

  toggleModule(module: TenantModule): void {
    const newState = !module.is_enabled;

    this.tenantService.updateModule(this.tenantId(), module.module_type, {
      ...module,
      is_enabled: newState
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          module.is_enabled = newState;
          this.showNotification(
            `Module ${newState ? 'activé' : 'désactivé'}`,
            'success'
          );
        },
        error: () => {
          this.showNotification('Erreur lors de la mise à jour', 'error');
        }
      });
  }

  // Helpers
  getTenantInitials(): string {
    const t = this.tenant();
    if (!t) return 'T';
    return t.name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
  }

  getThemeGradient(): string {
    const t = this.tenant();
    const primary = t?.theme?.primary_color || '#f97316';
    const secondary = t?.theme?.secondary_color || '#ea580c';
    return `linear-gradient(135deg, ${primary} 0%, ${secondary} 100%)`;
  }

  getPanelistsUsage(): number {
    const t = this.tenant();
    const s = this.stats();
    if (!t || !s) return 0;
    return ((s.panelists?.total || 0) / t.max_panelists) * 100;
  }

  getRewardSystemLabel(): string {
    const system = this.tenant()?.settings?.reward_system;
    const labels: Record<string, string> = {
      points: 'Points uniquement',
      xp: 'XP uniquement',
      both: 'Points + XP'
    };
    return labels[system || 'both'] || 'Points + XP';
  }

  getRegistrationModeLabel(): string {
    const mode = this.tenant()?.settings?.registration_mode;
    const labels: Record<string, string> = {
      open: 'Ouvert',
      invite: 'Sur invitation',
      approval: 'Avec approbation'
    };
    return labels[mode || 'open'] || 'Ouvert';
  }

  getLevelPercentage(count: number): number {
    const total = this.stats()?.panelists?.total || 1;
    return (count / total) * 100;
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat('fr-FR').format(value);
  }

  formatDate(dateString: string): string {
    if (!dateString) return '-';
    try {
      return new Date(dateString).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return '-';
    }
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
