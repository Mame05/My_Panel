// ================================================================
// TENANT THEME EDITOR COMPONENT - Personnalisation visuelle
// projects/admin-app/src/app/features/tenants/components/tenant-theme-editor/tenant-theme-editor.component.ts
// ================================================================

import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTabsModule } from '@angular/material/tabs';

// Service
import { TenantAdminService, TenantTheme, TenantFull } from '@services/tenant/tenant-admin.service';

@Component({
  selector: 'admin-tenant-theme-editor',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDividerModule,
    MatSnackBarModule,
    MatSlideToggleModule,
    MatTabsModule
  ],
  template: `
    <div class="theme-editor-container">

      <!-- Header -->
      <header class="editor-header">
        <div class="header-left">
          <button mat-icon-button (click)="goBack()" matTooltip="Retour">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <div class="header-info">
            <h1>Personnaliser le thème</h1>
            <p>{{ tenant()?.name || 'Chargement...' }}</p>
          </div>
        </div>
        <div class="header-actions">
          <button mat-stroked-button (click)="resetTheme()" [disabled]="isSaving()">
            <mat-icon>restart_alt</mat-icon>
            Réinitialiser
          </button>
          <button mat-raised-button color="primary" (click)="saveTheme()" [disabled]="isSaving()">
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
          <p>Chargement du thème...</p>
        </div>
      }

      @if (!isLoading() && form) {
        <div class="editor-content">

          <!-- Form -->
          <form [formGroup]="form" class="theme-form">

            <!-- Onglets -->
            <mat-tab-group animationDuration="200ms">

              <!-- Tab: Couleurs -->
              <mat-tab>
                <ng-template mat-tab-label>
                  <mat-icon>palette</mat-icon>
                  <span>Couleurs</span>
                </ng-template>

                <div class="tab-content">
                  <div class="colors-section">
                    <h3>Couleurs principales</h3>
                    <div class="colors-grid">
                      <div class="color-field">
                        <label>Couleur primaire</label>
                        <div class="color-input-group">
                          <input type="color" formControlName="primary_color" class="color-picker">
                          <input type="text" formControlName="primary_color" class="color-text" placeholder="#f97316">
                        </div>
                      </div>

                      <div class="color-field">
                        <label>Couleur secondaire</label>
                        <div class="color-input-group">
                          <input type="color" formControlName="secondary_color" class="color-picker">
                          <input type="text" formControlName="secondary_color" class="color-text" placeholder="#ea580c">
                        </div>
                      </div>

                      <div class="color-field">
                        <label>Couleur d'accent</label>
                        <div class="color-input-group">
                          <input type="color" formControlName="accent_color" class="color-picker">
                          <input type="text" formControlName="accent_color" class="color-text" placeholder="#10b981">
                        </div>
                      </div>
                    </div>

                    <h3>Couleurs de feedback</h3>
                    <div class="colors-grid">
                      <div class="color-field">
                        <label>Succès</label>
                        <div class="color-input-group">
                          <input type="color" formControlName="success_color" class="color-picker">
                          <input type="text" formControlName="success_color" class="color-text">
                        </div>
                      </div>

                      <div class="color-field">
                        <label>Warning</label>
                        <div class="color-input-group">
                          <input type="color" formControlName="warning_color" class="color-picker">
                          <input type="text" formControlName="warning_color" class="color-text">
                        </div>
                      </div>

                      <div class="color-field">
                        <label>Erreur</label>
                        <div class="color-input-group">
                          <input type="color" formControlName="error_color" class="color-picker">
                          <input type="text" formControlName="error_color" class="color-text">
                        </div>
                      </div>
                    </div>

                    <h3>Couleurs de fond et texte</h3>
                    <div class="colors-grid">
                      <div class="color-field">
                        <label>Fond</label>
                        <div class="color-input-group">
                          <input type="color" formControlName="background_color" class="color-picker">
                          <input type="text" formControlName="background_color" class="color-text">
                        </div>
                      </div>

                      <div class="color-field">
                        <label>Texte</label>
                        <div class="color-input-group">
                          <input type="color" formControlName="text_color" class="color-picker">
                          <input type="text" formControlName="text_color" class="color-text">
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </mat-tab>

              <!-- Tab: Apparence -->
              <mat-tab>
                <ng-template mat-tab-label>
                  <mat-icon>style</mat-icon>
                  <span>Apparence</span>
                </ng-template>

                <div class="tab-content">
                  <div class="appearance-section">
                    <div class="form-grid">
                      <mat-form-field appearance="outline">
                        <mat-label>Police de caractères</mat-label>
                        <mat-select formControlName="font_family">
                          <mat-option value="Inter">Inter</mat-option>
                          <mat-option value="Roboto">Roboto</mat-option>
                          <mat-option value="Open Sans">Open Sans</mat-option>
                          <mat-option value="Poppins">Poppins</mat-option>
                          <mat-option value="Montserrat">Montserrat</mat-option>
                          <mat-option value="Lato">Lato</mat-option>
                        </mat-select>
                        <mat-icon matPrefix>text_fields</mat-icon>
                      </mat-form-field>

                      <mat-form-field appearance="outline">
                        <mat-label>Rayon des bordures</mat-label>
                        <mat-select formControlName="border_radius">
                          <mat-option value="none">Aucun (0px)</mat-option>
                          <mat-option value="sm">Petit (4px)</mat-option>
                          <mat-option value="md">Moyen (8px)</mat-option>
                          <mat-option value="lg">Grand (12px)</mat-option>
                          <mat-option value="xl">Très grand (16px)</mat-option>
                          <mat-option value="full">Arrondi (9999px)</mat-option>
                        </mat-select>
                        <mat-icon matPrefix>rounded_corner</mat-icon>
                      </mat-form-field>

                      <mat-form-field appearance="outline">
                        <mat-label>Pack d'icônes</mat-label>
                        <mat-select formControlName="icon_pack">
                          <mat-option value="material">Material Icons</mat-option>
                          <mat-option value="material-outlined">Material Outlined</mat-option>
                          <mat-option value="material-rounded">Material Rounded</mat-option>
                          <mat-option value="fontawesome">Font Awesome</mat-option>
                        </mat-select>
                        <mat-icon matPrefix>emoji_symbols</mat-icon>
                      </mat-form-field>
                    </div>

                    <div class="toggle-section">
                      <div class="toggle-item">
                        <div class="toggle-info">
                          <mat-icon>dark_mode</mat-icon>
                          <div>
                            <span class="toggle-label">Mode sombre</span>
                            <span class="toggle-desc">Activer le thème sombre pour les utilisateurs</span>
                          </div>
                        </div>
                        <mat-slide-toggle formControlName="dark_mode_enabled" color="primary"></mat-slide-toggle>
                      </div>
                    </div>

                    @if (form.get('dark_mode_enabled')?.value) {
                      <h3>Couleurs mode sombre</h3>
                      <div class="colors-grid">
                        <div class="color-field">
                          <label>Primaire (sombre)</label>
                          <div class="color-input-group">
                            <input type="color" formControlName="dark_primary" class="color-picker">
                            <input type="text" formControlName="dark_primary" class="color-text">
                          </div>
                        </div>
                        <div class="color-field">
                          <label>Fond (sombre)</label>
                          <div class="color-input-group">
                            <input type="color" formControlName="dark_background" class="color-picker">
                            <input type="text" formControlName="dark_background" class="color-text">
                          </div>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              </mat-tab>

              <!-- Tab: Logo -->
              <mat-tab>
                <ng-template mat-tab-label>
                  <mat-icon>image</mat-icon>
                  <span>Logo & Images</span>
                </ng-template>

                <div class="tab-content">
                  <div class="logo-section">
                    <h3>Logo principal</h3>
                    <div class="logo-upload">
                      @if (form.get('logo_url')?.value) {
                        <div class="logo-preview">
                          <img [src]="form.get('logo_url')?.value" alt="Logo">
                          <button mat-icon-button class="remove-btn" (click)="removeLogo()">
                            <mat-icon>close</mat-icon>
                          </button>
                        </div>
                      } @else {
                        <div class="upload-zone" (click)="logoInput.click()">
                          <mat-icon>cloud_upload</mat-icon>
                          <span>Cliquez pour uploader un logo</span>
                          <small>PNG, JPG jusqu'à 2MB</small>
                        </div>
                      }
                      <input type="file" #logoInput hidden accept="image/*" (change)="onLogoSelected($event)">
                    </div>

                    <mat-form-field appearance="outline" class="full-width">
                      <mat-label>URL du logo (optionnel)</mat-label>
                      <input matInput formControlName="logo_url" placeholder="https://...">
                      <mat-icon matPrefix>link</mat-icon>
                    </mat-form-field>

                    <h3>Favicon</h3>
                    <mat-form-field appearance="outline" class="full-width">
                      <mat-label>URL du favicon</mat-label>
                      <input matInput formControlName="favicon_url" placeholder="https://...">
                      <mat-icon matPrefix>tab</mat-icon>
                    </mat-form-field>

                    <h3>Image de connexion</h3>
                    <mat-form-field appearance="outline" class="full-width">
                      <mat-label>URL de l'image de fond (page login)</mat-label>
                      <input matInput formControlName="login_bg_url" placeholder="https://...">
                      <mat-icon matPrefix>wallpaper</mat-icon>
                    </mat-form-field>
                  </div>
                </div>
              </mat-tab>

            </mat-tab-group>

          </form>

          <!-- Preview Panel -->
          <aside class="preview-panel">
            <h3>
              <mat-icon>preview</mat-icon>
              Aperçu en temps réel
            </h3>

            <div class="preview-device">
              <div class="device-frame">
                <!-- Preview Header -->
                <div class="preview-header" [style.background]="getPreviewGradient()">
                  @if (form.get('logo_url')?.value) {
                    <img [src]="form.get('logo_url')?.value" class="preview-logo" alt="Logo">
                  } @else {
                    <div class="preview-logo-placeholder">
                      <span>{{ tenant()?.name?.charAt(0) || 'T' }}</span>
                    </div>
                  }
                  <span class="preview-title">{{ tenant()?.name || 'Mon App' }}</span>
                </div>

                <!-- Preview Content -->
                <div class="preview-content" [style.background]="form.get('background_color')?.value">
                  <!-- Card Preview -->
                  <div class="preview-card" [style.border-radius]="getBorderRadius()">
                    <div class="preview-card-header">
                      <span [style.color]="form.get('text_color')?.value">Bienvenue !</span>
                    </div>
                    <div class="preview-card-body">
                      <button class="preview-btn primary" [style.background]="form.get('primary_color')?.value">
                        Participer
                      </button>
                      <button class="preview-btn secondary" [style.border-color]="form.get('secondary_color')?.value"
                              [style.color]="form.get('secondary_color')?.value">
                        En savoir plus
                      </button>
                    </div>
                  </div>

                  <!-- Status Badges Preview -->
                  <div class="preview-badges">
                    <span class="badge success" [style.background]="form.get('success_color')?.value + '20'"
                          [style.color]="form.get('success_color')?.value">Succès</span>
                    <span class="badge warning" [style.background]="form.get('warning_color')?.value + '20'"
                          [style.color]="form.get('warning_color')?.value">Warning</span>
                    <span class="badge error" [style.background]="form.get('error_color')?.value + '20'"
                          [style.color]="form.get('error_color')?.value">Erreur</span>
                  </div>
                </div>

                <!-- Preview Nav -->
                <div class="preview-nav" [style.background]="form.get('primary_color')?.value">
                  <div class="nav-item active">
                    <mat-icon>home</mat-icon>
                  </div>
                  <div class="nav-item">
                    <mat-icon>poll</mat-icon>
                  </div>
                  <div class="nav-item">
                    <mat-icon>person</mat-icon>
                  </div>
                </div>
              </div>
            </div>

            <!-- Color Presets -->
            <div class="color-presets">
              <h4>Thèmes prédéfinis</h4>
              <div class="presets-grid">
                <button class="preset-btn" (click)="applyPreset('orange')" matTooltip="Afrik Survey (Orange)">
                  <div class="preset-colors">
                    <span style="background: #f97316"></span>
                    <span style="background: #ea580c"></span>
                  </div>
                </button>
                <button class="preset-btn" (click)="applyPreset('blue')" matTooltip="Corporate (Bleu)">
                  <div class="preset-colors">
                    <span style="background: #3b82f6"></span>
                    <span style="background: #2563eb"></span>
                  </div>
                </button>
                <button class="preset-btn" (click)="applyPreset('green')" matTooltip="Nature (Vert)">
                  <div class="preset-colors">
                    <span style="background: #10b981"></span>
                    <span style="background: #059669"></span>
                  </div>
                </button>
                <button class="preset-btn" (click)="applyPreset('purple')" matTooltip="Premium (Violet)">
                  <div class="preset-colors">
                    <span style="background: #8b5cf6"></span>
                    <span style="background: #7c3aed"></span>
                  </div>
                </button>
                <button class="preset-btn" (click)="applyPreset('pink')" matTooltip="Moderne (Rose)">
                  <div class="preset-colors">
                    <span style="background: #ec4899"></span>
                    <span style="background: #db2777"></span>
                  </div>
                </button>
                <button class="preset-btn" (click)="applyPreset('teal')" matTooltip="Aqua (Cyan)">
                  <div class="preset-colors">
                    <span style="background: #14b8a6"></span>
                    <span style="background: #0d9488"></span>
                  </div>
                </button>
              </div>
            </div>
          </aside>

        </div>
      }

    </div>
  `,
  styleUrls: ['./tenant-theme-editor.component.scss']
})
export class TenantThemeEditorComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private tenantService = inject(TenantAdminService);

  // State
  tenant = signal<TenantFull | null>(null);
  isLoading = signal(true);
  isSaving = signal(false);
  tenantId = signal<number>(0);

  // Form
  form!: FormGroup;

  // Color presets
  presets = {
    orange: {
      primary_color: '#f97316',
      secondary_color: '#ea580c',
      accent_color: '#10b981'
    },
    blue: {
      primary_color: '#3b82f6',
      secondary_color: '#2563eb',
      accent_color: '#06b6d4'
    },
    green: {
      primary_color: '#10b981',
      secondary_color: '#059669',
      accent_color: '#f97316'
    },
    purple: {
      primary_color: '#8b5cf6',
      secondary_color: '#7c3aed',
      accent_color: '#ec4899'
    },
    pink: {
      primary_color: '#ec4899',
      secondary_color: '#db2777',
      accent_color: '#8b5cf6'
    },
    teal: {
      primary_color: '#14b8a6',
      secondary_color: '#0d9488',
      accent_color: '#f97316'
    }
  };

  ngOnInit(): void {
    this.initForm();

    const id = this.route.snapshot.params['id'];
    if (id) {
      this.tenantId.set(+id);
      this.loadTenant(+id);
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initForm(): void {
    this.form = this.fb.group({
      // Couleurs principales
      primary_color: ['#f97316'],
      secondary_color: ['#ea580c'],
      accent_color: ['#10b981'],
      // Couleurs de feedback
      success_color: ['#10b981'],
      warning_color: ['#f59e0b'],
      error_color: ['#ef4444'],
      // Fond et texte
      background_color: ['#f8fafc'],
      text_color: ['#1e293b'],
      // Apparence
      font_family: ['Inter'],
      border_radius: ['lg'],
      icon_pack: ['material'],
      // Mode sombre
      dark_mode_enabled: [false],
      dark_primary: ['#f97316'],
      dark_background: ['#1e293b'],
      // Images
      logo_url: [''],
      favicon_url: [''],
      login_bg_url: ['']
    });
  }

  private loadTenant(id: number): void {
    this.tenantService.getById(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (tenant) => {
          this.tenant.set(tenant);
          if (tenant.theme) {
            this.patchForm(tenant.theme);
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

  private patchForm(theme: TenantTheme): void {
    this.form.patchValue({
      primary_color: theme.primary_color,
      secondary_color: theme.secondary_color,
      accent_color: theme.accent_color,
      success_color: theme.success_color,
      warning_color: theme.warning_color,
      error_color: theme.error_color,
      background_color: theme.background_color,
      text_color: theme.text_color,
      font_family: theme.font_family,
      border_radius: theme.border_radius,
      icon_pack: theme.icon_pack,
      dark_mode_enabled: theme.dark_mode_enabled,
      dark_primary: theme.dark_primary || '#f97316',
      dark_background: theme.dark_background || '#1e293b',
      logo_url: theme.logo_url || '',
      favicon_url: theme.favicon_url || '',
      login_bg_url: theme.login_bg_url || ''
    });
  }

  saveTheme(): void {
    this.isSaving.set(true);

    const themeData = this.form.value;

    this.tenantService.updateTheme(this.tenantId(), themeData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.showNotification('Thème enregistré avec succès', 'success');
        },
        error: (error) => {
          this.isSaving.set(false);
          this.showNotification(error.error?.message || 'Erreur', 'error');
        }
      });
  }

  resetTheme(): void {
    if (!confirm('Réinitialiser le thème aux valeurs par défaut ?')) return;

    this.isSaving.set(true);

    this.tenantService.resetTheme(this.tenantId())
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (theme) => {
          this.patchForm(theme);
          this.isSaving.set(false);
          this.showNotification('Thème réinitialisé', 'success');
        },
        error: (error) => {
          this.isSaving.set(false);
          this.showNotification(error.error?.message || 'Erreur', 'error');
        }
      });
  }

  applyPreset(preset: keyof typeof this.presets): void {
    const colors = this.presets[preset];
    this.form.patchValue(colors);
  }

  onLogoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    // Vérifier la taille (2MB max)
    if (file.size > 2 * 1024 * 1024) {
      this.showNotification('Image trop lourde (max 2MB)', 'error');
      return;
    }

    // Upload
    this.tenantService.uploadLogo(this.tenantId(), file)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (result) => {
          this.form.patchValue({ logo_url: result.url });
          this.showNotification('Logo uploadé', 'success');
        },
        error: (error) => {
          this.showNotification(error.error?.message || 'Erreur upload', 'error');
        }
      });
  }

  removeLogo(): void {
    this.form.patchValue({ logo_url: '' });
  }

  goBack(): void {
    this.router.navigate(['/tenants', this.tenantId()]);
  }

  // Preview helpers
  getPreviewGradient(): string {
    const primary = this.form.get('primary_color')?.value || '#f97316';
    const secondary = this.form.get('secondary_color')?.value || '#ea580c';
    return `linear-gradient(135deg, ${primary} 0%, ${secondary} 100%)`;
  }

  getBorderRadius(): string {
    const radius = this.form.get('border_radius')?.value;
    const map: Record<string, string> = {
      none: '0px',
      sm: '4px',
      md: '8px',
      lg: '12px',
      xl: '16px',
      full: '9999px'
    };
    return map[radius] || '12px';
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
