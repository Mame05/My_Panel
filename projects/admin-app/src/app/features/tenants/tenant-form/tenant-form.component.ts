// ================================================================
// TENANT FORM COMPONENT - Création / Édition de tenant
// projects/admin-app/src/app/features/tenants/tenant-form/tenant-form.component.ts
// ================================================================

import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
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
import { MatSliderModule } from '@angular/material/slider';
import { MatStepperModule } from '@angular/material/stepper';

// Service
import { TenantAdminService, TenantFull, CreateTenantDto, UpdateTenantDto } from '@services/tenant/tenant-admin.service';

@Component({
  selector: 'admin-tenant-form',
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
    MatSliderModule,
    MatStepperModule
  ],
  template: `
    <div class="tenant-form-container">

      <!-- Header -->
      <header class="form-header">
        <div class="header-left">
          <button mat-icon-button (click)="goBack()" matTooltip="Retour">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <div class="header-info">
            <h1>{{ isEditMode() ? 'Modifier le tenant' : 'Créer un tenant' }}</h1>
            <p>{{ isEditMode() ? 'Modifiez les informations du tenant' : 'Configurez un nouvel espace client' }}</p>
          </div>
        </div>
      </header>

      <!-- Loading -->
      @if (isLoading()) {
        <div class="loading-state">
          <mat-spinner diameter="48"></mat-spinner>
          <p>{{ isEditMode() ? 'Chargement du tenant...' : 'Création en cours...' }}</p>
        </div>
      }

      <!-- Form -->
      @if (!isLoading() || !isEditMode()) {
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="tenant-form">

          <!-- Section: Informations de base -->
          <section class="form-section">
            <div class="section-header">
              <div class="section-icon">
                <mat-icon>business</mat-icon>
              </div>
              <div class="section-info">
                <h2>Informations de base</h2>
                <p>Identité et configuration principale du tenant</p>
              </div>
            </div>

            <div class="form-grid">
              <!-- Nom -->
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Nom du tenant</mat-label>
                <input matInput formControlName="name" placeholder="Ex: L'ARCHER Sondages">
                <mat-icon matPrefix>badge</mat-icon>
                <mat-hint>Nom affiché dans l'interface</mat-hint>
                @if (form.get('name')?.hasError('required') && form.get('name')?.touched) {
                  <mat-error>Le nom est requis</mat-error>
                }
              </mat-form-field>

              <!-- Code -->
              <mat-form-field appearance="outline">
                <mat-label>Code unique</mat-label>
                <input matInput formControlName="code" placeholder="Ex: larcher"
                       [readonly]="isEditMode()"
                       (input)="onCodeInput($event)">
                <mat-icon matPrefix>fingerprint</mat-icon>
                <mat-hint>Identifiant technique (minuscules, sans espaces)</mat-hint>
                @if (form.get('code')?.hasError('required') && form.get('code')?.touched) {
                  <mat-error>Le code est requis</mat-error>
                }
                @if (form.get('code')?.hasError('pattern')) {
                  <mat-error>Uniquement lettres minuscules, chiffres et underscores</mat-error>
                }
              </mat-form-field>

              <!-- Domaine -->
              <mat-form-field appearance="outline">
                <mat-label>Domaine</mat-label>
                <input matInput formControlName="domain" placeholder="Ex: sondages.larcher.com">
                <mat-icon matPrefix>language</mat-icon>
                <mat-hint>Domaine principal du tenant</mat-hint>
              </mat-form-field>

              <!-- Domaine personnalisé -->
              <mat-form-field appearance="outline">
                <mat-label>Domaine personnalisé</mat-label>
                <input matInput formControlName="custom_domain" placeholder="Ex: enquetes.monentreprise.sn">
                <mat-icon matPrefix>dns</mat-icon>
                <mat-hint>Domaine personnalisé (optionnel)</mat-hint>
              </mat-form-field>
            </div>
          </section>

          <!-- Section: Limites -->
          <section class="form-section">
            <div class="section-header">
              <div class="section-icon secondary">
                <mat-icon>tune</mat-icon>
              </div>
              <div class="section-info">
                <h2>Limites et quotas</h2>
                <p>Définissez les capacités du tenant</p>
              </div>
            </div>

            <div class="form-grid three-cols">
              <!-- Max Panélistes -->
              <div class="slider-field">
                <label>
                  <mat-icon>people</mat-icon>
                  Panélistes maximum
                </label>
                <div class="slider-with-input">
                  <mat-slider min="100" max="100000" step="100" discrete>
                    <input matSliderThumb formControlName="max_panelists">
                  </mat-slider>
                  <span class="slider-value">{{ form.get('max_panelists')?.value | number }}</span>
                </div>
              </div>

              <!-- Max Sondages -->
              <div class="slider-field">
                <label>
                  <mat-icon>poll</mat-icon>
                  Sondages maximum
                </label>
                <div class="slider-with-input">
                  <mat-slider min="10" max="10000" step="10" discrete>
                    <input matSliderThumb formControlName="max_surveys">
                  </mat-slider>
                  <span class="slider-value">{{ form.get('max_surveys')?.value | number }}</span>
                </div>
              </div>

              <!-- Max Admins -->
              <div class="slider-field">
                <label>
                  <mat-icon>admin_panel_settings</mat-icon>
                  Administrateurs maximum
                </label>
                <div class="slider-with-input">
                  <mat-slider min="1" max="100" step="1" discrete>
                    <input matSliderThumb formControlName="max_admins">
                  </mat-slider>
                  <span class="slider-value">{{ form.get('max_admins')?.value }}</span>
                </div>
              </div>
            </div>
          </section>

          <!-- Section: Statut (Mode édition uniquement) -->
          @if (isEditMode()) {
            <section class="form-section">
              <div class="section-header">
                <div class="section-icon warning">
                  <mat-icon>toggle_on</mat-icon>
                </div>
                <div class="section-info">
                  <h2>Statut du tenant</h2>
                  <p>Gérez l'état du tenant</p>
                </div>
              </div>

              <div class="form-grid">
                <mat-form-field appearance="outline">
                  <mat-label>Statut</mat-label>
                  <mat-select formControlName="status">
                    <mat-option value="active">
                      <div class="status-option">
                        <mat-icon class="status-active">check_circle</mat-icon>
                        Actif
                      </div>
                    </mat-option>
                    <mat-option value="inactive">
                      <div class="status-option">
                        <mat-icon class="status-inactive">pause_circle</mat-icon>
                        Inactif
                      </div>
                    </mat-option>
                    <mat-option value="suspended">
                      <div class="status-option">
                        <mat-icon class="status-suspended">warning</mat-icon>
                        Suspendu
                      </div>
                    </mat-option>
                  </mat-select>
                </mat-form-field>
              </div>
            </section>
          }

          <!-- Actions -->
          <div class="form-actions">
            <button mat-stroked-button type="button" (click)="goBack()">
              <mat-icon>close</mat-icon>
              Annuler
            </button>

            <div class="action-group">
              @if (isEditMode()) {
                <button mat-stroked-button type="button" (click)="resetForm()">
                  <mat-icon>refresh</mat-icon>
                  Réinitialiser
                </button>
              }

              <button mat-raised-button color="primary" type="submit"
                      [disabled]="form.invalid || isSaving()">
                @if (isSaving()) {
                  <mat-spinner diameter="20"></mat-spinner>
                } @else {
                  <mat-icon>{{ isEditMode() ? 'save' : 'add' }}</mat-icon>
                }
                {{ isEditMode() ? 'Enregistrer' : 'Créer le tenant' }}
              </button>
            </div>
          </div>

        </form>
      }

      <!-- Preview Card -->
      @if (!isLoading()) {
        <aside class="preview-card">
          <h3>
            <mat-icon>preview</mat-icon>
            Aperçu
          </h3>

          <div class="preview-content">
            <div class="preview-avatar">
              <span>{{ getPreviewInitials() }}</span>
            </div>
            <div class="preview-info">
              <span class="preview-name">{{ form.get('name')?.value || 'Nom du tenant' }}</span>
              <span class="preview-code">{{ form.get('code')?.value || 'code' }}</span>
            </div>
          </div>

          <mat-divider></mat-divider>

          <div class="preview-stats">
            <div class="preview-stat">
              <mat-icon>people</mat-icon>
              <span>{{ form.get('max_panelists')?.value | number }} panélistes max</span>
            </div>
            <div class="preview-stat">
              <mat-icon>poll</mat-icon>
              <span>{{ form.get('max_surveys')?.value | number }} sondages max</span>
            </div>
            <div class="preview-stat">
              <mat-icon>admin_panel_settings</mat-icon>
              <span>{{ form.get('max_admins')?.value }} admins max</span>
            </div>
          </div>

          @if (form.get('domain')?.value) {
            <mat-divider></mat-divider>
            <div class="preview-domain">
              <mat-icon>language</mat-icon>
              <span>{{ form.get('domain')?.value }}</span>
            </div>
          }
        </aside>
      }

    </div>
  `,
  styleUrls: ['./tenant-form.component.scss']
})
export class TenantFormComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private tenantService = inject(TenantAdminService);

  // State
  isEditMode = signal(false);
  isLoading = signal(false);
  isSaving = signal(false);
  tenantId = signal<number | null>(null);
  originalTenant = signal<TenantFull | null>(null);

  // Form
  form: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    code: ['', [Validators.required, Validators.pattern(/^[a-z0-9_]+$/)]],
    domain: [''],
    custom_domain: [''],
    max_panelists: [10000],
    max_surveys: [100],
    max_admins: [10],
    status: ['active']
  });

  ngOnInit(): void {
    // Déterminer le mode (création ou édition)
    const id = this.route.snapshot.params['id'];
    const mode = this.route.snapshot.data['mode'];

    if (id && mode !== 'create') {
      this.isEditMode.set(true);
      this.tenantId.set(+id);
      this.loadTenant(+id);
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadTenant(id: number): void {
    this.isLoading.set(true);

    this.tenantService.getById(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (tenant) => {
          this.originalTenant.set(tenant);
          this.patchForm(tenant);
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Erreur:', error);
          this.showNotification('Tenant non trouvé', 'error');
          this.router.navigate(['/tenants']);
        }
      });
  }

  private patchForm(tenant: TenantFull): void {
    this.form.patchValue({
      name: tenant.name,
      code: tenant.code,
      domain: tenant.domain || '',
      custom_domain: tenant.custom_domain || '',
      max_panelists: tenant.max_panelists,
      max_surveys: tenant.max_surveys,
      max_admins: tenant.max_admins,
      status: tenant.status
    });
  }

  onCodeInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    // Forcer les minuscules et remplacer les espaces par des underscores
    input.value = input.value.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    this.form.get('code')?.setValue(input.value);
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);

    if (this.isEditMode()) {
      this.updateTenant();
    } else {
      this.createTenant();
    }
  }

  private createTenant(): void {
    const data: CreateTenantDto = {
      code: this.form.get('code')?.value,
      name: this.form.get('name')?.value,
      domain: this.form.get('domain')?.value || undefined,
      custom_domain: this.form.get('custom_domain')?.value || undefined,
      max_panelists: this.form.get('max_panelists')?.value,
      max_surveys: this.form.get('max_surveys')?.value,
      max_admins: this.form.get('max_admins')?.value
    };

    this.tenantService.create(data)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (tenant) => {
          this.isSaving.set(false);
          this.showNotification(`Tenant "${tenant.name}" créé avec succès`, 'success');
          this.router.navigate(['/tenants', tenant.id]);
        },
        error: (error) => {
          this.isSaving.set(false);
          console.error('Erreur:', error);
          this.showNotification(
            error.error?.message || 'Erreur lors de la création',
            'error'
          );
        }
      });
  }

  private updateTenant(): void {
    const id = this.tenantId();
    if (!id) return;

    const data: UpdateTenantDto = {
      name: this.form.get('name')?.value,
      domain: this.form.get('domain')?.value || undefined,
      custom_domain: this.form.get('custom_domain')?.value || undefined,
      max_panelists: this.form.get('max_panelists')?.value,
      max_surveys: this.form.get('max_surveys')?.value,
      max_admins: this.form.get('max_admins')?.value,
      status: this.form.get('status')?.value
    };

    this.tenantService.update(id, data)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.showNotification('Tenant mis à jour avec succès', 'success');
          this.router.navigate(['/tenants', id]);
        },
        error: (error) => {
          this.isSaving.set(false);
          console.error('Erreur:', error);
          this.showNotification(
            error.error?.message || 'Erreur lors de la mise à jour',
            'error'
          );
        }
      });
  }

  resetForm(): void {
    const original = this.originalTenant();
    if (original) {
      this.patchForm(original);
    }
  }

  goBack(): void {
    if (this.isEditMode() && this.tenantId()) {
      this.router.navigate(['/tenants', this.tenantId()]);
    } else {
      this.router.navigate(['/tenants']);
    }
  }

  getPreviewInitials(): string {
    const name = this.form.get('name')?.value || '';
    if (!name) return 'T';
    return name.split(' ').map((w: string) => w[0]).join('').substring(0, 2).toUpperCase();
  }

  private showNotification(message: string, type: 'success' | 'error' | 'info'): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 5000,
      panelClass: [`${type}-snackbar`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }
}
