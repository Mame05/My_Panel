// ================================================================
// TENANT HOME CONFIG COMPONENT - Configuration page d'accueil
// projects/admin-app/src/app/features/tenants/components/tenant-home-config/tenant-home-config.component.ts
// ================================================================

import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatSliderModule } from '@angular/material/slider';
import { MatDividerModule } from '@angular/material/divider';

// Service
import { TenantAdminService, TenantFull, TenantHomeConfig } from '@services/tenant/tenant-admin.service';

interface HomeSection {
  key: string;
  title: string;
  icon: string;
  enabled: boolean;
  order: number;
}

@Component({
  selector: 'admin-tenant-home-config',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    DragDropModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatSlideToggleModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatSnackBarModule,
    MatExpansionModule,
    MatSliderModule,
    MatDividerModule
  ],
  template: `
    <div class="home-config-container">

      <!-- Header -->
      <header class="config-header">
        <div class="header-left">
          <button mat-icon-button (click)="goBack()" matTooltip="Retour">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <div class="header-info">
            <h1>Configuration page d'accueil</h1>
            <p>{{ tenant()?.name || 'Chargement...' }}</p>
          </div>
        </div>
        <div class="header-actions">
          <button mat-raised-button color="primary" (click)="saveConfig()" [disabled]="isSaving()">
            @if (isSaving()) {
              <mat-spinner diameter="20"></mat-spinner>
            } @else {
              <mat-icon>save</mat-icon>
            }
            Enregistrer
          </button>
        </div>
      </header>

      <!-- Loading -->
      @if (isLoading()) {
        <div class="loading-state">
          <mat-spinner diameter="48"></mat-spinner>
          <p>Chargement de la configuration...</p>
        </div>
      }

      @if (!isLoading() && homeConfig) {
        <div class="config-content">

          <!-- Left: Configuration -->
          <div class="config-form">

            <!-- Layout général -->
            <mat-expansion-panel expanded>
              <mat-expansion-panel-header>
                <mat-panel-title>
                  <mat-icon>dashboard</mat-icon>
                  Layout général
                </mat-panel-title>
              </mat-expansion-panel-header>

              <div class="panel-content">
                <div class="layout-options">
                  <div class="layout-option"
                       [class.selected]="homeConfig.layout_type === 'cards'"
                       (click)="homeConfig.layout_type = 'cards'">
                    <mat-icon>view_module</mat-icon>
                    <span>Cartes</span>
                  </div>
                  <div class="layout-option"
                       [class.selected]="homeConfig.layout_type === 'list'"
                       (click)="homeConfig.layout_type = 'list'">
                    <mat-icon>view_list</mat-icon>
                    <span>Liste</span>
                  </div>
                  <div class="layout-option"
                       [class.selected]="homeConfig.layout_type === 'compact'"
                       (click)="homeConfig.layout_type = 'compact'">
                    <mat-icon>view_compact</mat-icon>
                    <span>Compact</span>
                  </div>
                </div>

                <div class="form-grid">
                  <mat-form-field appearance="outline">
                    <mat-label>Espacement des sections</mat-label>
                    <mat-select [(ngModel)]="homeConfig.section_spacing">
                      <mat-option value="compact">Compact (8px)</mat-option>
                      <mat-option value="normal">Normal (16px)</mat-option>
                      <mat-option value="relaxed">Relaxé (24px)</mat-option>
                    </mat-select>
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Style des cartes</mat-label>
                    <mat-select [(ngModel)]="homeConfig.card_style">
                      <mat-option value="elevated">Élevé (ombres)</mat-option>
                      <mat-option value="outlined">Contours</mat-option>
                      <mat-option value="flat">Plat</mat-option>
                    </mat-select>
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Rayon des cartes</mat-label>
                    <mat-select [(ngModel)]="homeConfig.card_border_radius">
                      <mat-option value="none">Aucun</mat-option>
                      <mat-option value="sm">Petit (8px)</mat-option>
                      <mat-option value="md">Moyen (12px)</mat-option>
                      <mat-option value="lg">Grand (16px)</mat-option>
                      <mat-option value="xl">Très grand (24px)</mat-option>
                    </mat-select>
                  </mat-form-field>
                </div>
              </div>
            </mat-expansion-panel>

            <!-- Section Bienvenue -->
            <mat-expansion-panel>
              <mat-expansion-panel-header>
                <mat-panel-title>
                  <mat-icon>waving_hand</mat-icon>
                  Section Bienvenue
                </mat-panel-title>
                <mat-panel-description>
                  <mat-slide-toggle
                    [(ngModel)]="homeConfig.welcome_section_enabled"
                    (click)="$event.stopPropagation()"
                    color="primary">
                  </mat-slide-toggle>
                </mat-panel-description>
              </mat-expansion-panel-header>

              <div class="panel-content">
                @if (homeConfig.welcome_section_enabled) {
                  <div class="toggles-list">
                    <div class="toggle-item">
                      <div class="toggle-info">
                        <mat-icon>account_circle</mat-icon>
                        <span>Afficher l'avatar</span>
                      </div>
                      <mat-slide-toggle [(ngModel)]="homeConfig.welcome_show_avatar" color="primary"></mat-slide-toggle>
                    </div>

                    <div class="toggle-item">
                      <div class="toggle-info">
                        <mat-icon>military_tech</mat-icon>
                        <span>Afficher le niveau</span>
                      </div>
                      <mat-slide-toggle [(ngModel)]="homeConfig.welcome_show_level" color="primary"></mat-slide-toggle>
                    </div>

                    <div class="toggle-item">
                      <div class="toggle-info">
                        <mat-icon>monetization_on</mat-icon>
                        <span>Afficher les points</span>
                      </div>
                      <mat-slide-toggle [(ngModel)]="homeConfig.welcome_show_points" color="primary"></mat-slide-toggle>
                    </div>
                  </div>
                }
              </div>
            </mat-expansion-panel>

            <!-- Actions rapides -->
            <mat-expansion-panel>
              <mat-expansion-panel-header>
                <mat-panel-title>
                  <mat-icon>touch_app</mat-icon>
                  Actions rapides
                </mat-panel-title>
                <mat-panel-description>
                  <mat-slide-toggle
                    [(ngModel)]="homeConfig.quick_actions_enabled"
                    (click)="$event.stopPropagation()"
                    color="primary">
                  </mat-slide-toggle>
                </mat-panel-description>
              </mat-expansion-panel-header>

              <div class="panel-content">
                @if (homeConfig.quick_actions_enabled) {
                  <div class="quick-actions-styles">
                    <div class="style-option"
                         [class.selected]="homeConfig.quick_actions_style === 'icons'"
                         (click)="homeConfig.quick_actions_style = 'icons'">
                      <mat-icon>apps</mat-icon>
                      <span>Icônes</span>
                    </div>
                    <div class="style-option"
                         [class.selected]="homeConfig.quick_actions_style === 'buttons'"
                         (click)="homeConfig.quick_actions_style = 'buttons'">
                      <mat-icon>smart_button</mat-icon>
                      <span>Boutons</span>
                    </div>
                    <div class="style-option"
                         [class.selected]="homeConfig.quick_actions_style === 'cards'"
                         (click)="homeConfig.quick_actions_style = 'cards'">
                      <mat-icon>view_agenda</mat-icon>
                      <span>Cartes</span>
                    </div>
                  </div>
                }
              </div>
            </mat-expansion-panel>

            <!-- Carousel -->
            <mat-expansion-panel>
              <mat-expansion-panel-header>
                <mat-panel-title>
                  <mat-icon>view_carousel</mat-icon>
                  Carousel
                </mat-panel-title>
                <mat-panel-description>
                  <mat-slide-toggle
                    [(ngModel)]="homeConfig.carousel_enabled"
                    (click)="$event.stopPropagation()"
                    color="primary">
                  </mat-slide-toggle>
                </mat-panel-description>
              </mat-expansion-panel-header>

              <div class="panel-content">
                @if (homeConfig.carousel_enabled) {
                  <div class="toggle-item">
                    <div class="toggle-info">
                      <mat-icon>play_circle</mat-icon>
                      <span>Lecture automatique</span>
                    </div>
                    <mat-slide-toggle [(ngModel)]="homeConfig.carousel_autoplay" color="primary"></mat-slide-toggle>
                  </div>

                  @if (homeConfig.carousel_autoplay) {
                    <div class="slider-field">
                      <label>Intervalle entre les slides</label>
                      <div class="slider-row">
                        <mat-slider min="2000" max="10000" step="500" discrete>
                          <input matSliderThumb [(ngModel)]="homeConfig.carousel_interval">
                        </mat-slider>
                        <span class="slider-value">{{ homeConfig!.carousel_interval! / 1000 }}s</span>
                      </div>
                    </div>
                  }
                }
              </div>
            </mat-expansion-panel>

            <!-- Ordre des sections -->
            <mat-expansion-panel expanded>
              <mat-expansion-panel-header>
                <mat-panel-title>
                  <mat-icon>reorder</mat-icon>
                  Ordre des sections
                </mat-panel-title>
              </mat-expansion-panel-header>

              <div class="panel-content">
                <p class="hint">Glissez-déposez pour réorganiser les sections</p>

                <div class="sections-list" cdkDropList (cdkDropListDropped)="onSectionDrop($event)">
                  @for (section of sections; track section.key) {
                    <div class="section-item" cdkDrag [class.disabled]="!section.enabled">
                      <div class="drag-handle" cdkDragHandle>
                        <mat-icon>drag_indicator</mat-icon>
                      </div>
                      <mat-icon class="section-icon">{{ section.icon }}</mat-icon>
                      <span class="section-title">{{ section.title }}</span>
                      <mat-slide-toggle
                        [(ngModel)]="section.enabled"
                        color="primary"
                        (change)="onSectionToggle(section)">
                      </mat-slide-toggle>
                    </div>
                  }
                </div>
              </div>
            </mat-expansion-panel>

          </div>

          <!-- Right: Preview -->
          <aside class="preview-panel">
            <h3>
              <mat-icon>phone_iphone</mat-icon>
              Aperçu mobile
            </h3>

            <div class="phone-frame">
              <div class="phone-screen">
                <!-- Status bar -->
                <div class="status-bar">
                  <span>9:41</span>
                  <div class="status-icons">
                    <mat-icon>signal_cellular_alt</mat-icon>
                    <mat-icon>wifi</mat-icon>
                    <mat-icon>battery_full</mat-icon>
                  </div>
                </div>

                <!-- Header -->
                <div class="preview-header" [style.background]="tenant()?.theme?.primary_color || '#f97316'">
                  <span>{{ tenant()?.name }}</span>
                </div>

                <!-- Content -->
                <div class="preview-content" [class]="'spacing-' + homeConfig.section_spacing">

                  <!-- Welcome Section -->
                  @if (homeConfig.welcome_section_enabled) {
                    <div class="preview-section welcome-section">
                      <div class="welcome-header">
                        @if (homeConfig.welcome_show_avatar) {
                          <div class="avatar"></div>
                        }
                        <div class="welcome-text">
                          <span class="greeting">Bonjour, Amadou 👋</span>
                          @if (homeConfig.welcome_show_level) {
                            <span class="level">Niveau 5</span>
                          }
                        </div>
                        @if (homeConfig.welcome_show_points) {
                          <div class="points-badge">1,250 pts</div>
                        }
                      </div>
                    </div>
                  }

                  <!-- Quick Actions -->
                  @if (homeConfig.quick_actions_enabled) {
                    <div class="preview-section quick-actions" [class]="'style-' + homeConfig.quick_actions_style">
                      @for (action of previewQuickActions; track action.icon) {
                        <div class="quick-action-item">
                          <mat-icon>{{ action.icon }}</mat-icon>
                          <span>{{ action.label }}</span>
                        </div>
                      }
                    </div>
                  }

                  <!-- Carousel -->
                  @if (homeConfig.carousel_enabled) {
                    <div class="preview-section carousel-section">
                      <div class="carousel-slide" [style.background]="tenant()?.theme?.primary_color || '#f97316'">
                        <span>Nouveau sondage disponible !</span>
                      </div>
                      <div class="carousel-dots">
                        <span class="dot active"></span>
                        <span class="dot"></span>
                        <span class="dot"></span>
                      </div>
                    </div>
                  }

                  <!-- Sections -->
                  @for (section of enabledSections(); track section.key) {
                    <div class="preview-section content-section"
                         [class]="'card-' + homeConfig.card_style"
                         [style.border-radius]="getCardRadius()">
                      <div class="section-header">
                        <mat-icon>{{ section.icon }}</mat-icon>
                        <span>{{ section.title }}</span>
                      </div>
                      <div class="section-placeholder"></div>
                    </div>
                  }

                </div>

                <!-- Bottom Nav -->
                <div class="preview-nav">
                  <mat-icon>home</mat-icon>
                  <mat-icon>poll</mat-icon>
                  <mat-icon>military_tech</mat-icon>
                  <mat-icon>person</mat-icon>
                </div>
              </div>
            </div>
          </aside>

        </div>
      }

    </div>
  `,
  styleUrls: ['./tenant-home-config.component.scss']
})
export class TenantHomeConfigComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private tenantService = inject(TenantAdminService);

  // State
  tenant = signal<TenantFull | null>(null);
  isLoading = signal(true);
  isSaving = signal(false);
  tenantId = signal<number>(0);

  // Home config model
  homeConfig: Partial<TenantHomeConfig> = {};

  // Sections disponibles
  sections: HomeSection[] = [
    { key: 'surveys', title: 'Sondages récents', icon: 'poll', enabled: true, order: 1 },
    { key: 'activities', title: 'Activités', icon: 'sports_esports', enabled: true, order: 2 },
    { key: 'news', title: 'Actualités', icon: 'newspaper', enabled: true, order: 3 },
    { key: 'leaderboard', title: 'Classement', icon: 'leaderboard', enabled: false, order: 4 },
    { key: 'badges', title: 'Mes badges', icon: 'military_tech', enabled: true, order: 5 },
    { key: 'stats', title: 'Mes statistiques', icon: 'analytics', enabled: false, order: 6 }
  ];

  // Preview data
  previewQuickActions = [
    { icon: 'poll', label: 'Sondages' },
    { icon: 'payments', label: 'Retrait' },
    { icon: 'person', label: 'Profil' },
    { icon: 'help', label: 'Aide' }
  ];

  // Computed
  enabledSections = computed(() =>
    this.sections.filter(s => s.enabled).sort((a, b) => a.order - b.order)
  );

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
          if (tenant.home_config) {
            this.homeConfig = { ...tenant.home_config };
            this.loadSectionsConfig();
          } else {
            this.initDefaultConfig();
          }
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Erreur:', error);
          this.showNotification('Tenant non trouvé', 'error');
          this.router.navigate(['/tenants']);
        }
      });
  }

  private initDefaultConfig(): void {
    this.homeConfig = {
      layout_type: 'cards',
      section_spacing: 'normal',
      card_style: 'elevated',
      card_border_radius: 'lg',
      welcome_section_enabled: true,
      welcome_show_avatar: true,
      welcome_show_level: true,
      welcome_show_points: true,
      quick_actions_enabled: true,
      quick_actions_style: 'icons',
      carousel_enabled: true,
      carousel_autoplay: true,
      carousel_interval: 5000
    };
  }

  private loadSectionsConfig(): void {
    // Si sections_config existe dans homeConfig, l'utiliser
    if (this.homeConfig.sections_config) {
      const config = this.homeConfig.sections_config as any[];
      config.forEach((item: any) => {
        const section = this.sections.find(s => s.key === item.key);
        if (section) {
          section.enabled = item.enabled;
          section.order = item.order;
        }
      });
      this.sections.sort((a, b) => a.order - b.order);
    }
  }

  onSectionDrop(event: CdkDragDrop<HomeSection[]>): void {
    moveItemInArray(this.sections, event.previousIndex, event.currentIndex);
    this.sections.forEach((section, index) => {
      section.order = index + 1;
    });
  }

  onSectionToggle(section: HomeSection): void {
    // Trigger change detection
    this.sections = [...this.sections];
  }

  getCardRadius(): string {
    const map: Record<string, string> = {
      none: '0px',
      sm: '8px',
      md: '12px',
      lg: '16px',
      xl: '24px'
    };
    return map[this.homeConfig.card_border_radius || 'lg'] || '16px';
  }

  saveConfig(): void {
    this.isSaving.set(true);

    // Préparer sections_config
    const sectionsConfig = this.sections.map(s => ({
      key: s.key,
      enabled: s.enabled,
      order: s.order
    }));

    const configToSave = {
      ...this.homeConfig,
      sections_config: sectionsConfig
    };

    this.tenantService.updateHomeConfig(this.tenantId(), configToSave)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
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
