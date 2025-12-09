// ================================================================
// TENANT NAVIGATION CONFIG COMPONENT - Gestion du menu
// projects/admin-app/src/app/features/tenants/components/tenant-navigation-config/tenant-navigation-config.component.ts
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
import { MatDividerModule } from '@angular/material/divider';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';

// Service
import {
  TenantAdminService,
  TenantFull,
  TenantNavigationConfig,
  TenantMenuItem
} from '@services/tenant/tenant-admin.service';

@Component({
  selector: 'admin-tenant-navigation-config',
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
    MatDividerModule,
    MatDialogModule
  ],
  template: `
    <div class="navigation-config-container">

      <!-- Header -->
      <header class="config-header">
        <div class="header-left">
          <button mat-icon-button (click)="goBack()" matTooltip="Retour">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <div class="header-info">
            <h1>Configuration de la navigation</h1>
            <p>{{ tenant()?.name || 'Chargement...' }}</p>
          </div>
        </div>
        <div class="header-actions">
          <button mat-stroked-button (click)="addMenuItem()">
            <mat-icon>add</mat-icon>
            Ajouter un élément
          </button>
          <button mat-raised-button color="primary" (click)="saveAll()" [disabled]="isSaving()">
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
          <p>Chargement de la navigation...</p>
        </div>
      }

      @if (!isLoading()) {
        <div class="config-content">

          <!-- Navigation Settings -->
          <section class="nav-settings-section">
            <h3>
              <mat-icon>settings</mat-icon>
              Paramètres généraux
            </h3>

            <div class="settings-grid">
              <mat-form-field appearance="outline">
                <mat-label>Type de navigation</mat-label>
                <mat-select [(ngModel)]="navConfig.navigation_type">
                  <mat-option value="bottom">Barre en bas</mat-option>
                  <mat-option value="sidebar">Menu latéral</mat-option>
                  <mat-option value="top">Barre en haut</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Style de navigation</mat-label>
                <mat-select [(ngModel)]="navConfig.nav_style">
                  <mat-option value="simple">Simple</mat-option>
                  <mat-option value="elevated">Élevée</mat-option>
                  <mat-option value="gradient">Dégradé</mat-option>
                  <mat-option value="transparent">Transparente</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Style des icônes</mat-label>
                <mat-select [(ngModel)]="navConfig.icon_style">
                  <mat-option value="filled">Remplies</mat-option>
                  <mat-option value="outlined">Contours</mat-option>
                  <mat-option value="rounded">Arrondies</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Taille des icônes</mat-label>
                <mat-select [(ngModel)]="navConfig.icon_size">
                  <mat-option value="small">Petit (20px)</mat-option>
                  <mat-option value="medium">Moyen (24px)</mat-option>
                  <mat-option value="large">Grand (28px)</mat-option>
                </mat-select>
              </mat-form-field>
            </div>

            <!-- Couleurs -->
            <div class="colors-row">
              <div class="color-field">
                <label>Fond</label>
                <div class="color-input">
                  <input type="color" [(ngModel)]="navConfig.nav_background_color">
                  <input type="text" [(ngModel)]="navConfig.nav_background_color">
                </div>
              </div>
              <div class="color-field">
                <label>Actif</label>
                <div class="color-input">
                  <input type="color" [(ngModel)]="navConfig.nav_active_color">
                  <input type="text" [(ngModel)]="navConfig.nav_active_color">
                </div>
              </div>
              <div class="color-field">
                <label>Inactif</label>
                <div class="color-input">
                  <input type="color" [(ngModel)]="navConfig.nav_inactive_color">
                  <input type="text" [(ngModel)]="navConfig.nav_inactive_color">
                </div>
              </div>
            </div>

            <!-- Toggles -->
            <div class="toggles-row">
              <div class="toggle-item">
                <span>Afficher les labels</span>
                <mat-slide-toggle [(ngModel)]="navConfig.show_labels" color="primary"></mat-slide-toggle>
              </div>
              <div class="toggle-item">
                <span>Labels actifs uniquement</span>
                <mat-slide-toggle [(ngModel)]="navConfig.show_labels_active_only" color="primary"></mat-slide-toggle>
              </div>
              <div class="toggle-item">
                <span>Animations</span>
                <mat-slide-toggle [(ngModel)]="navConfig.enable_animations" color="primary"></mat-slide-toggle>
              </div>
              <div class="toggle-item">
                <span>Afficher badges</span>
                <mat-slide-toggle [(ngModel)]="navConfig.show_badges" color="primary"></mat-slide-toggle>
              </div>
              <div class="toggle-item">
                <span>Cacher au scroll</span>
                <mat-slide-toggle [(ngModel)]="navConfig.hide_on_scroll" color="primary"></mat-slide-toggle>
              </div>
              <div class="toggle-item">
                <span>Retour haptique</span>
                <mat-slide-toggle [(ngModel)]="navConfig.haptic_feedback" color="primary"></mat-slide-toggle>
              </div>
            </div>
          </section>

          <!-- Menu Items -->
          <section class="menu-items-section">
            <div class="section-header">
              <h3>
                <mat-icon>menu</mat-icon>
                Éléments du menu
              </h3>
              <span class="items-count">{{ menuItems().length }} éléments</span>
            </div>

            <!-- Drag & Drop List -->
            <div class="menu-items-list" cdkDropList (cdkDropListDropped)="onItemDrop($event)">
              @for (item of menuItems(); track item.id; let i = $index) {
                <div class="menu-item-card" cdkDrag [class.hidden]="!item.is_visible">
                  <!-- Drag Handle -->
                  <div class="drag-handle" cdkDragHandle>
                    <mat-icon>drag_indicator</mat-icon>
                  </div>

                  <!-- Order -->
                  <div class="item-order">{{ i + 1 }}</div>

                  <!-- Icon -->
                  <div class="item-icon">
                    <mat-icon>{{ item.icon_name }}</mat-icon>
                  </div>

                  <!-- Info -->
                  <div class="item-info">
                    <div class="item-labels">
                      <input type="text" [(ngModel)]="item.label_fr" placeholder="Label FR" class="label-input">
                      <input type="text" [(ngModel)]="item.label_en" placeholder="Label EN" class="label-input small">
                    </div>
                    <div class="item-meta">
                      <span class="item-route">{{ item.route }}</span>
                      @if (item.depends_on_module) {
                        <span class="item-module">{{ item.depends_on_module }}</span>
                      }
                    </div>
                  </div>

                  <!-- Config -->
                  <div class="item-config">
                    <mat-form-field appearance="outline" class="icon-select">
                      <mat-select [(ngModel)]="item.icon_name">
                        @for (icon of availableIcons; track icon) {
                          <mat-option [value]="icon">
                            <mat-icon>{{ icon }}</mat-icon>
                            {{ icon }}
                          </mat-option>
                        }
                      </mat-select>
                    </mat-form-field>
                  </div>

                  <!-- Visibility Toggle -->
                  <div class="item-visibility">
                    <mat-slide-toggle [(ngModel)]="item.is_visible" color="primary"
                                      matTooltip="Visibilité"></mat-slide-toggle>
                  </div>

                  <!-- Actions -->
                  <div class="item-actions">
                    <button mat-icon-button (click)="editItem(item)" matTooltip="Modifier">
                      <mat-icon>edit</mat-icon>
                    </button>
                    <button mat-icon-button (click)="deleteItem(item)" matTooltip="Supprimer" class="delete-btn">
                      <mat-icon>delete</mat-icon>
                    </button>
                  </div>
                </div>
              }

              @if (menuItems().length === 0) {
                <div class="empty-state">
                  <mat-icon>menu_open</mat-icon>
                  <p>Aucun élément de menu</p>
                  <button mat-stroked-button (click)="addMenuItem()">
                    <mat-icon>add</mat-icon>
                    Ajouter un élément
                  </button>
                </div>
              }
            </div>
          </section>

          <!-- Preview -->
          <aside class="preview-section">
            <h3>
              <mat-icon>preview</mat-icon>
              Aperçu
            </h3>

            <div class="preview-device">
              <div class="device-screen">
                <!-- Preview content placeholder -->
                <div class="preview-content">
                  <div class="preview-header" [style.background]="tenant()?.theme?.primary_color || '#f97316'">
                    <span>{{ tenant()?.name }}</span>
                  </div>
                  <div class="preview-body"></div>
                </div>

                <!-- Preview Navigation -->
                <div class="preview-nav"
                     [style.background]="navConfig.nav_background_color"
                     [class]="'nav-' + navConfig.nav_style">
                  @for (item of visibleMenuItems(); track item.id; let i = $index) {
                    <div class="preview-nav-item"
                         [class.active]="i === 0"
                         [style.color]="i === 0 ? navConfig.nav_active_color : navConfig.nav_inactive_color">
                      <mat-icon>{{ item.icon_name }}</mat-icon>
                      @if (navConfig.show_labels && (!navConfig.show_labels_active_only || i === 0)) {
                        <span class="nav-label">{{ item.label_fr }}</span>
                      }
                    </div>
                  }
                </div>
              </div>
            </div>
          </aside>

        </div>
      }

    </div>
  `,
  styleUrls: ['./tenant-navigation-config.component.scss']
})
export class TenantNavigationConfigComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);
  private tenantService = inject(TenantAdminService);

  // State
  tenant = signal<TenantFull | null>(null);
  menuItems = signal<TenantMenuItem[]>([]);
  isLoading = signal(true);
  isSaving = signal(false);
  tenantId = signal<number>(0);

  // Navigation config
  navConfig: Partial<TenantNavigationConfig> = {
    navigation_type: 'bottom',
    nav_style: 'elevated',
    nav_background_color: '#ffffff',
    nav_active_color: '#f97316',
    nav_inactive_color: '#6b7280',
    icon_style: 'filled',
    icon_size: 'medium',
    show_labels: true,
    show_labels_active_only: false,
    enable_animations: true,
    show_badges: true,
    hide_on_scroll: false,
    haptic_feedback: true
  };

  // Available icons
  availableIcons = [
    'home', 'poll', 'quiz', 'how_to_vote', 'forum', 'sports_esports',
    'newspaper', 'analytics', 'military_tech', 'payments', 'person',
    'settings', 'notifications', 'search', 'favorite', 'star',
    'shopping_cart', 'chat', 'help', 'info', 'leaderboard'
  ];

  // Computed
  visibleMenuItems = computed(() =>
    this.menuItems().filter(item => item.is_visible).slice(0, 5)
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

          if (tenant.navigation_config) {
            this.navConfig = { ...this.navConfig, ...tenant.navigation_config };
            this.menuItems.set(tenant.navigation_config.menu_items || []);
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

  onItemDrop(event: CdkDragDrop<TenantMenuItem[]>): void {
    const items = [...this.menuItems()];
    moveItemInArray(items, event.previousIndex, event.currentIndex);

    // Update sort_order
    items.forEach((item, index) => {
      item.sort_order = index + 1;
    });

    this.menuItems.set(items);
  }

  addMenuItem(): void {
    const newItem: Partial<TenantMenuItem> = {
      key: `item_${Date.now()}`,
      label_fr: 'Nouvel élément',
      label_en: 'New item',
      icon_name: 'home',
      icon_library: 'material',
      route: '/home',
      position: 'main',
      sort_order: this.menuItems().length + 1,
      is_visible: true,
      require_auth: true,
      min_level: 0,
      show_badge: false
    };

    this.tenantService.addMenuItem(this.tenantId(), newItem)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (item) => {
          this.menuItems.set([...this.menuItems(), item]);
          this.showNotification('Élément ajouté', 'success');
        },
        error: (error) => {
          this.showNotification(error.error?.message || 'Erreur', 'error');
        }
      });
  }

  editItem(item: TenantMenuItem): void {
    // TODO: Open dialog for editing
    console.log('Edit item:', item);
  }

  deleteItem(item: TenantMenuItem): void {
    if (!confirm(`Supprimer "${item.label_fr}" ?`)) return;

    this.tenantService.removeMenuItem(this.tenantId(), item.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.menuItems.set(this.menuItems().filter(i => i.id !== item.id));
          this.showNotification('Élément supprimé', 'success');
        },
        error: (error) => {
          this.showNotification(error.error?.message || 'Erreur', 'error');
        }
      });
  }

  saveAll(): void {
    this.isSaving.set(true);

    // Save navigation config
    this.tenantService.updateNavigation(this.tenantId(), this.navConfig)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          // Save menu items order
          const reorderData = this.menuItems().map((item, index) => ({
            id: item.id,
            sort_order: index + 1
          }));

          this.tenantService.reorderMenuItems(this.tenantId(), reorderData)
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
