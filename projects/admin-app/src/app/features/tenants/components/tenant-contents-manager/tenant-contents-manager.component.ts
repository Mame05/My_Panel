// ================================================================
// TENANT CONTENTS MANAGER COMPONENT - Gestion des contenus
// projects/admin-app/src/app/features/tenants/components/tenant-contents-manager/tenant-contents-manager.component.ts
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
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTableModule } from '@angular/material/table';
import { MatMenuModule } from '@angular/material/menu';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatChipsModule } from '@angular/material/chips';
import {TenantAdminService, TenantFull, TenantContent} from '@services/tenant/tenant-admin.service';
import {MatDivider} from '@angular/material/divider';


// Service


@Component({
  selector: 'admin-tenant-contents-manager',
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
    MatSelectModule,
    MatSnackBarModule,
    MatTabsModule,
    MatTableModule,
    MatMenuModule,
    MatDialogModule,
    MatChipsModule,
    MatDivider
  ],
  template: `
    <div class="contents-manager-container">

      <!-- Header -->
      <header class="manager-header">
        <div class="header-left">
          <button mat-icon-button (click)="goBack()" matTooltip="Retour">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <div class="header-info">
            <h1>Gestion des contenus</h1>
            <p>{{ tenant()?.name || 'Chargement...' }}</p>
          </div>
        </div>
        <div class="header-actions">
          <button mat-raised-button color="primary" (click)="openCreateDialog()">
            <mat-icon>add</mat-icon>
            Nouveau contenu
          </button>
        </div>
      </header>

      <!-- Loading -->
      @if (isLoading()) {
        <div class="loading-state">
          <mat-spinner diameter="48"></mat-spinner>
          <p>Chargement des contenus...</p>
        </div>
      }

      @if (!isLoading()) {
        <!-- Tabs par type de contenu -->
        <mat-tab-group animationDuration="200ms" (selectedTabChange)="onTabChange($event)">

          <!-- Tab: Tous -->
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon>folder</mat-icon>
              <span>Tous</span>
              <span class="tab-badge">{{ contents().length }}</span>
            </ng-template>
          </mat-tab>

          <!-- Tab: Banners -->
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon>view_carousel</mat-icon>
              <span>Banners</span>
              <span class="tab-badge">{{ getContentsByType('banner').length }}</span>
            </ng-template>
          </mat-tab>

          <!-- Tab: Promotions -->
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon>local_offer</mat-icon>
              <span>Promotions</span>
              <span class="tab-badge">{{ getContentsByType('promotion').length }}</span>
            </ng-template>
          </mat-tab>

          <!-- Tab: Annonces -->
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon>campaign</mat-icon>
              <span>Annonces</span>
              <span class="tab-badge">{{ getContentsByType('announcement').length }}</span>
            </ng-template>
          </mat-tab>

          <!-- Tab: Pages -->
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon>article</mat-icon>
              <span>Pages</span>
              <span class="tab-badge">{{ getContentsByType('page').length }}</span>
            </ng-template>
          </mat-tab>

        </mat-tab-group>

        <!-- Contents Grid -->
        <div class="contents-grid">
          @if (filteredContents().length === 0) {
            <div class="empty-state">
              <mat-icon>inbox</mat-icon>
              <h3>Aucun contenu</h3>
              <p>Créez votre premier contenu pour personnaliser l'expérience utilisateur</p>
              <button mat-raised-button color="primary" (click)="openCreateDialog()">
                <mat-icon>add</mat-icon>
                Créer un contenu
              </button>
            </div>
          } @else {
            @for (content of filteredContents(); track content.id) {
              <div class="content-card" [class.inactive]="!content.is_active">
                <!-- Header -->
                <div class="card-header">
                  <div class="content-type" [class]="'type-' + content.content_type">
                    <mat-icon>{{ getContentTypeIcon(content.content_type) }}</mat-icon>
                    <span>{{ getContentTypeLabel(content.content_type) }}</span>
                  </div>
                  <button mat-icon-button [matMenuTriggerFor]="contentMenu">
                    <mat-icon>more_vert</mat-icon>
                  </button>

                  <mat-menu #contentMenu="matMenu">
                    <button mat-menu-item (click)="editContent(content)">
                      <mat-icon>edit</mat-icon>
                      <span>Modifier</span>
                    </button>
                    <button mat-menu-item (click)="duplicateContent(content)">
                      <mat-icon>content_copy</mat-icon>
                      <span>Dupliquer</span>
                    </button>
                    <button mat-menu-item (click)="toggleContentStatus(content)">
                      <mat-icon>{{ content.is_active ? 'visibility_off' : 'visibility' }}</mat-icon>
                      <span>{{ content.is_active ? 'Désactiver' : 'Activer' }}</span>
                    </button>
                    <mat-divider></mat-divider>
                    <button mat-menu-item class="delete-action" (click)="deleteContent(content)">
                      <mat-icon>delete</mat-icon>
                      <span>Supprimer</span>
                    </button>
                  </mat-menu>
                </div>

                <!-- Preview Image -->
                @if (content.image_url) {
                  <div class="card-image">
                    <img [src]="content.image_url" [alt]="content.title_fr">
                  </div>
                } @else {
                  <div class="card-image placeholder">
                    <mat-icon>image</mat-icon>
                  </div>
                }

                <!-- Content -->
                <div class="card-content">
                  <h3>{{ content.title_fr || 'Sans titre' }}</h3>
                  @if (content.content_fr) {
                    <p class="content-preview">{{ content.content_fr | slice:0:100 }}...</p>
                  }

                  <!-- Meta -->
                  <div class="card-meta">
                    @if (content.start_date || content.end_date) {
                      <div class="meta-item">
                        <mat-icon>event</mat-icon>
                        <span>
                          @if (content.start_date) {
                            {{ formatDate(content.start_date) }}
                          }
                          @if (content.end_date) {
                            → {{ formatDate(content.end_date) }}
                          }
                        </span>
                      </div>
                    }
                    @if (content.cta_link) {
                      <div class="meta-item">
                        <mat-icon>link</mat-icon>
                        <span>{{ content.cta_link }}</span>
                      </div>
                    }
                  </div>
                </div>

                <!-- Footer -->
                <div class="card-footer">
                  <div class="status-badge" [class.active]="content.is_active">
                    <mat-icon>{{ content.is_active ? 'check_circle' : 'cancel' }}</mat-icon>
                    <span>{{ content.is_active ? 'Actif' : 'Inactif' }}</span>
                  </div>
                  <span class="order-badge">Ordre: {{ content.sort_order }}</span>
                </div>
              </div>
            }
          }
        </div>

        <!-- Create/Edit Dialog (inline form) -->
        @if (showForm()) {
          <div class="form-overlay" (click)="closeForm()">
            <div class="form-dialog" (click)="$event.stopPropagation()">
              <div class="dialog-header">
                <h2>{{ editingContent() ? 'Modifier le contenu' : 'Nouveau contenu' }}</h2>
                <button mat-icon-button (click)="closeForm()">
                  <mat-icon>close</mat-icon>
                </button>
              </div>

              <div class="dialog-content">
                <div class="form-grid">
                  <mat-form-field appearance="outline" class="full-width">
                    <mat-label>Type de contenu</mat-label>
                    <mat-select [(ngModel)]="formData.content_type">
                      <mat-option value="banner">Banner (Carousel)</mat-option>
                      <mat-option value="promotion">Promotion</mat-option>
                      <mat-option value="announcement">Annonce</mat-option>
                      <mat-option value="page">Page personnalisée</mat-option>
                    </mat-select>
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Clé unique</mat-label>
                    <input matInput [(ngModel)]="formData.content_key" placeholder="ex: summer_promo">
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Ordre d'affichage</mat-label>
                    <input matInput type="number" [(ngModel)]="formData.sort_order" min="0">
                  </mat-form-field>

                  <mat-form-field appearance="outline" class="full-width">
                    <mat-label>Titre (Français)</mat-label>
                    <input matInput [(ngModel)]="formData.title_fr" placeholder="Titre du contenu">
                  </mat-form-field>

                  <mat-form-field appearance="outline" class="full-width">
                    <mat-label>Titre (Anglais)</mat-label>
                    <input matInput [(ngModel)]="formData.title_en" placeholder="Content title">
                  </mat-form-field>

                  <mat-form-field appearance="outline" class="full-width">
                    <mat-label>Contenu (Français)</mat-label>
                    <textarea matInput [(ngModel)]="formData.content_fr" rows="3"></textarea>
                  </mat-form-field>

                  <mat-form-field appearance="outline" class="full-width">
                    <mat-label>URL de l'image</mat-label>
                    <input matInput [(ngModel)]="formData.image_url" placeholder="https://...">
                    <mat-icon matPrefix>image</mat-icon>
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Texte du bouton (FR)</mat-label>
                    <input matInput [(ngModel)]="formData.cta_text_fr" placeholder="En savoir plus">
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Lien du bouton</mat-label>
                    <input matInput [(ngModel)]="formData.cta_link" placeholder="/page ou https://...">
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Date de début</mat-label>
                    <input matInput type="date" [(ngModel)]="formData.start_date">
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Date de fin</mat-label>
                    <input matInput type="date" [(ngModel)]="formData.end_date">
                  </mat-form-field>
                </div>

                <div class="toggle-row">
                  <span>Contenu actif</span>
                  <mat-slide-toggle [(ngModel)]="formData.is_active" color="primary"></mat-slide-toggle>
                </div>
              </div>

              <div class="dialog-actions">
                <button mat-stroked-button (click)="closeForm()">Annuler</button>
                <button mat-raised-button color="primary" (click)="saveContent()" [disabled]="isSaving()">
                  @if (isSaving()) {
                    <mat-spinner diameter="20"></mat-spinner>
                  } @else {
                    <mat-icon>save</mat-icon>
                  }
                  {{ editingContent() ? 'Modifier' : 'Créer' }}
                </button>
              </div>
            </div>
          </div>
        }
      }

    </div>
  `,
  styleUrls: ['./tenant-contents-manager.component.scss']
})
export class TenantContentsManagerComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private tenantService = inject(TenantAdminService);

  // State
  tenant = signal<TenantFull | null>(null);
  contents = signal<TenantContent[]>([]);
  isLoading = signal(true);
  isSaving = signal(false);
  tenantId = signal<number>(0);
  selectedTab = signal<string>('all');
  showForm = signal(false);
  editingContent = signal<TenantContent | null>(null);

  // Form data
  formData: Partial<TenantContent> = this.getEmptyFormData();

  // Computed
  filteredContents = computed(() => {
    const tab = this.selectedTab();
    if (tab === 'all') return this.contents();
    return this.contents().filter(c => c.content_type === tab);
  });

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
          this.loadContents();
        },
        error: (error) => {
          console.error('Erreur:', error);
          this.showNotification('Tenant non trouvé', 'error');
          this.router.navigate(['/tenants']);
        }
      });
  }

  private loadContents(): void {
    this.tenantService.getContents(this.tenantId())
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (contents) => {
          this.contents.set(contents);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        }
      });
  }

  onTabChange(event: any): void {
    const tabs = ['all', 'banner', 'promotion', 'announcement', 'page'];
    this.selectedTab.set(tabs[event.index] || 'all');
  }

  getContentsByType(type: string): TenantContent[] {
    return this.contents().filter(c => c.content_type === type);
  }

  getContentTypeIcon(type: string): string {
    const icons: Record<string, string> = {
      banner: 'view_carousel',
      promotion: 'local_offer',
      announcement: 'campaign',
      page: 'article'
    };
    return icons[type] || 'description';
  }

  getContentTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      banner: 'Banner',
      promotion: 'Promotion',
      announcement: 'Annonce',
      page: 'Page'
    };
    return labels[type] || type;
  }

  formatDate(dateString: string | null): string {
    if (!dateString) return '';
    try {
      return new Date(dateString).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short'
      });
    } catch {
      return '';
    }
  }

  private getEmptyFormData(): Partial<TenantContent> {
    return {
      content_type: 'banner',
      content_key: '',
      title_fr: '',
      title_en: '',
      content_fr: '',
      content_en: '',
      image_url: '',
      cta_text_fr: '',
      cta_link: '',
      is_active: true,
      sort_order: 0,
      start_date: null,
      end_date: null
    };
  }

  openCreateDialog(): void {
    this.formData = this.getEmptyFormData();
    this.formData.sort_order = this.contents().length + 1;
    this.editingContent.set(null);
    this.showForm.set(true);
  }

  editContent(content: TenantContent): void {
    this.formData = { ...content };
    this.editingContent.set(content);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingContent.set(null);
    this.formData = this.getEmptyFormData();
  }

  saveContent(): void {
    this.isSaving.set(true);

    const editing = this.editingContent();

    if (editing) {
      // Update
      this.tenantService.updateContent(this.tenantId(), editing.id, this.formData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.isSaving.set(false);
            this.closeForm();
            this.loadContents();
            this.showNotification('Contenu modifié', 'success');
          },
          error: (error) => {
            this.isSaving.set(false);
            this.showNotification(error.error?.message || 'Erreur', 'error');
          }
        });
    } else {
      // Create
      this.tenantService.addContent(this.tenantId(), this.formData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.isSaving.set(false);
            this.closeForm();
            this.loadContents();
            this.showNotification('Contenu créé', 'success');
          },
          error: (error) => {
            this.isSaving.set(false);
            this.showNotification(error.error?.message || 'Erreur', 'error');
          }
        });
    }
  }

  duplicateContent(content: TenantContent): void {
    this.formData = {
      ...content,
      content_key: `${content.content_key}_copy`,
      title_fr: `${content.title_fr} (copie)`,
      sort_order: this.contents().length + 1
    };
    delete (this.formData as any).id;
    this.editingContent.set(null);
    this.showForm.set(true);
  }

  toggleContentStatus(content: TenantContent): void {
    this.tenantService.updateContent(this.tenantId(), content.id, {
      is_active: !content.is_active
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadContents();
          this.showNotification(
            content.is_active ? 'Contenu désactivé' : 'Contenu activé',
            'success'
          );
        },
        error: (error) => {
          this.showNotification(error.error?.message || 'Erreur', 'error');
        }
      });
  }

  deleteContent(content: TenantContent): void {
    if (!confirm(`Supprimer "${content.title_fr || content.content_key}" ?`)) return;

    this.tenantService.removeContent(this.tenantId(), content.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadContents();
          this.showNotification('Contenu supprimé', 'success');
        },
        error: (error) => {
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
