// ================================================================
// TENANT SETTINGS CONFIG COMPONENT - Paramètres du tenant
// projects/admin-app/src/app/features/tenants/components/tenant-settings-config/tenant-settings-config.component.ts
// ================================================================

import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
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
import { MatExpansionModule } from '@angular/material/expansion';
import { MatChipsModule } from '@angular/material/chips';
import { MatSliderModule } from '@angular/material/slider';

// Service
import { TenantAdminService, TenantFull, TenantSettings } from '@services/tenant/tenant-admin.service';

@Component({
  selector: 'admin-tenant-settings-config',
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
    MatExpansionModule,
    MatChipsModule,
    MatSliderModule
  ],
  template: `
    <div class="settings-config-container">

      <!-- Header -->
      <header class="config-header">
        <div class="header-left">
          <button mat-icon-button (click)="goBack()" matTooltip="Retour">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <div class="header-info">
            <h1>Paramètres du tenant</h1>
            <p>{{ tenant()?.name || 'Chargement...' }}</p>
          </div>
        </div>
        <div class="header-actions">
          <button mat-raised-button color="primary" (click)="saveSettings()" [disabled]="isSaving()">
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
          <p>Chargement des paramètres...</p>
        </div>
      }

      @if (!isLoading() && settings) {
        <div class="settings-content">

          <!-- Section: Langue et Localisation -->
          <mat-expansion-panel expanded>
            <mat-expansion-panel-header>
              <mat-panel-title>
                <mat-icon>language</mat-icon>
                Langue et Localisation
              </mat-panel-title>
            </mat-expansion-panel-header>

            <div class="panel-content">
              <div class="form-grid">
                <mat-form-field appearance="outline">
                  <mat-label>Langue par défaut</mat-label>
                  <mat-select [(ngModel)]="settings.default_language">
                    <mat-option value="fr">🇫🇷 Français</mat-option>
                    <mat-option value="en">🇬🇧 English</mat-option>
                  </mat-select>
                </mat-form-field>

                <div class="info-box">
                  <mat-icon>info</mat-icon>
                  <span>Les panélistes verront l'interface dans cette langue par défaut</span>
                </div>
              </div>

              <h4>Pays supportés</h4>
              <div class="countries-grid">
                @for (country of availableCountries; track country.id) {
                  <div class="country-chip"
                       [class.selected]="isCountrySelected(country.id)"
                       (click)="toggleCountry(country.id)">
                    <span class="flag">{{ country.flag }}</span>
                    <span class="name">{{ country.name }}</span>
                    @if (isCountrySelected(country.id)) {
                      <mat-icon class="check">check_circle</mat-icon>
                    }
                  </div>
                }
              </div>
            </div>
          </mat-expansion-panel>

          <!-- Section: Système de Récompenses -->
          <mat-expansion-panel expanded>
            <mat-expansion-panel-header>
              <mat-panel-title>
                <mat-icon>stars</mat-icon>
                Système de Récompenses
              </mat-panel-title>
            </mat-expansion-panel-header>

            <div class="panel-content">
              <div class="reward-system-selector">
                <div class="reward-option"
                     [class.selected]="settings.reward_system === 'points'"
                     (click)="settings.reward_system = 'points'">
                  <mat-icon>monetization_on</mat-icon>
                  <span class="option-title">Points uniquement</span>
                  <span class="option-desc">1 point = 1 FCFA</span>
                </div>
                <div class="reward-option"
                     [class.selected]="settings.reward_system === 'xp'"
                     (click)="settings.reward_system = 'xp'">
                  <mat-icon>trending_up</mat-icon>
                  <span class="option-title">XP uniquement</span>
                  <span class="option-desc">Progression de niveau</span>
                </div>
                <div class="reward-option"
                     [class.selected]="settings.reward_system === 'both'"
                     (click)="settings.reward_system = 'both'">
                  <mat-icon>workspace_premium</mat-icon>
                  <span class="option-title">Points + XP</span>
                  <span class="option-desc">Système complet</span>
                </div>
              </div>

              <div class="form-grid">
                <div class="slider-field">
                  <label>
                    <mat-icon>sync_alt</mat-icon>
                    Ratio Points → XP
                  </label>
                  <div class="slider-row">
                    <mat-slider min="1" max="100" step="1" discrete>
                      <input matSliderThumb [(ngModel)]="settings.points_to_xp_ratio">
                    </mat-slider>
                    <span class="slider-value">{{ settings.points_to_xp_ratio }} pts = 1 XP</span>
                  </div>
                </div>

                <div class="slider-field">
                  <label>
                    <mat-icon>card_giftcard</mat-icon>
                    Récompense sondage par défaut
                  </label>
                  <div class="slider-row">
                    <mat-slider min="0" max="500" step="5" discrete>
                      <input matSliderThumb [(ngModel)]="settings.default_survey_reward">
                    </mat-slider>
                    <span class="slider-value">{{ settings.default_survey_reward }} pts</span>
                  </div>
                </div>
              </div>

              <div class="toggle-item">
                <div class="toggle-info">
                  <mat-icon>swap_horiz</mat-icon>
                  <div>
                    <span class="toggle-label">Transfert de points entre panélistes</span>
                    <span class="toggle-desc">Permettre aux panélistes de s'envoyer des points</span>
                  </div>
                </div>
                <mat-slide-toggle [(ngModel)]="settings.allow_point_transfer" color="primary"></mat-slide-toggle>
              </div>
            </div>
          </mat-expansion-panel>

          <!-- Section: Inscription et Vérification -->
          <mat-expansion-panel>
            <mat-expansion-panel-header>
              <mat-panel-title>
                <mat-icon>person_add</mat-icon>
                Inscription et Vérification
              </mat-panel-title>
            </mat-expansion-panel-header>

            <div class="panel-content">
              <div class="registration-modes">
                <div class="mode-option"
                     [class.selected]="settings.registration_mode === 'open'"
                     (click)="settings.registration_mode = 'open'">
                  <mat-icon>lock_open</mat-icon>
                  <div class="mode-info">
                    <span class="mode-title">Ouvert</span>
                    <span class="mode-desc">Tout le monde peut s'inscrire</span>
                  </div>
                </div>
                <div class="mode-option"
                     [class.selected]="settings.registration_mode === 'invite'"
                     (click)="settings.registration_mode = 'invite'">
                  <mat-icon>mail</mat-icon>
                  <div class="mode-info">
                    <span class="mode-title">Sur invitation</span>
                    <span class="mode-desc">Code d'invitation requis</span>
                  </div>
                </div>
                <div class="mode-option"
                     [class.selected]="settings.registration_mode === 'approval'"
                     (click)="settings.registration_mode = 'approval'">
                  <mat-icon>verified_user</mat-icon>
                  <div class="mode-info">
                    <span class="mode-title">Avec approbation</span>
                    <span class="mode-desc">Validation admin requise</span>
                  </div>
                </div>
              </div>

              <div class="slider-field">
                <label>
                  <mat-icon>cake</mat-icon>
                  Âge minimum requis
                </label>
                <div class="slider-row">
                  <mat-slider min="13" max="25" step="1" discrete>
                    <input matSliderThumb [(ngModel)]="settings.min_age">
                  </mat-slider>
                  <span class="slider-value">{{ settings.min_age }} ans</span>
                </div>
              </div>

              <div class="toggles-grid">
                <div class="toggle-item">
                  <div class="toggle-info">
                    <mat-icon>phone_android</mat-icon>
                    <div>
                      <span class="toggle-label">Vérification téléphone</span>
                      <span class="toggle-desc">SMS de confirmation requis</span>
                    </div>
                  </div>
                  <mat-slide-toggle [(ngModel)]="settings.require_phone_verify" color="primary"></mat-slide-toggle>
                </div>

                <div class="toggle-item">
                  <div class="toggle-info">
                    <mat-icon>email</mat-icon>
                    <div>
                      <span class="toggle-label">Vérification email</span>
                      <span class="toggle-desc">Email de confirmation requis</span>
                    </div>
                  </div>
                  <mat-slide-toggle [(ngModel)]="settings.require_email_verify" color="primary"></mat-slide-toggle>
                </div>

                <div class="toggle-item">
                  <div class="toggle-info">
                    <mat-icon>badge</mat-icon>
                    <div>
                      <span class="toggle-label">Profil complet requis</span>
                      <span class="toggle-desc">Pour participer aux sondages</span>
                    </div>
                  </div>
                  <mat-slide-toggle [(ngModel)]="settings.require_profile_complete" color="primary"></mat-slide-toggle>
                </div>
              </div>
            </div>
          </mat-expansion-panel>

          <!-- Section: Fonctionnalités Sociales -->
          <mat-expansion-panel>
            <mat-expansion-panel-header>
              <mat-panel-title>
                <mat-icon>groups</mat-icon>
                Fonctionnalités Sociales
              </mat-panel-title>
            </mat-expansion-panel-header>

            <div class="panel-content">
              <div class="toggles-grid">
                <div class="toggle-item">
                  <div class="toggle-info">
                    <mat-icon>comment</mat-icon>
                    <div>
                      <span class="toggle-label">Commentaires</span>
                      <span class="toggle-desc">Permettre les commentaires sur les sondages</span>
                    </div>
                  </div>
                  <mat-slide-toggle [(ngModel)]="settings.enable_comments" color="primary"></mat-slide-toggle>
                </div>

                <div class="toggle-item">
                  <div class="toggle-info">
                    <mat-icon>favorite</mat-icon>
                    <div>
                      <span class="toggle-label">Likes</span>
                      <span class="toggle-desc">Permettre les likes sur les contenus</span>
                    </div>
                  </div>
                  <mat-slide-toggle [(ngModel)]="settings.enable_likes" color="primary"></mat-slide-toggle>
                </div>

                <div class="toggle-item">
                  <div class="toggle-info">
                    <mat-icon>share</mat-icon>
                    <div>
                      <span class="toggle-label">Partages</span>
                      <span class="toggle-desc">Permettre le partage sur réseaux sociaux</span>
                    </div>
                  </div>
                  <mat-slide-toggle [(ngModel)]="settings.enable_shares" color="primary"></mat-slide-toggle>
                </div>

                <div class="toggle-item">
                  <div class="toggle-info">
                    <mat-icon>leaderboard</mat-icon>
                    <div>
                      <span class="toggle-label">Classement</span>
                      <span class="toggle-desc">Afficher le leaderboard des panélistes</span>
                    </div>
                  </div>
                  <mat-slide-toggle [(ngModel)]="settings.enable_leaderboard" color="primary"></mat-slide-toggle>
                </div>
              </div>
            </div>
          </mat-expansion-panel>

          <!-- Section: Notifications -->
          <mat-expansion-panel>
            <mat-expansion-panel-header>
              <mat-panel-title>
                <mat-icon>notifications</mat-icon>
                Notifications
              </mat-panel-title>
            </mat-expansion-panel-header>

            <div class="panel-content">
              <div class="toggles-grid">
                <div class="toggle-item">
                  <div class="toggle-info">
                    <mat-icon>smartphone</mat-icon>
                    <div>
                      <span class="toggle-label">Notifications Push</span>
                      <span class="toggle-desc">Notifications mobiles en temps réel</span>
                    </div>
                  </div>
                  <mat-slide-toggle [(ngModel)]="settings.enable_push" color="primary"></mat-slide-toggle>
                </div>

                <div class="toggle-item">
                  <div class="toggle-info">
                    <mat-icon>email</mat-icon>
                    <div>
                      <span class="toggle-label">Notifications Email</span>
                      <span class="toggle-desc">Emails pour nouveaux sondages, etc.</span>
                    </div>
                  </div>
                  <mat-slide-toggle [(ngModel)]="settings.enable_email" color="primary"></mat-slide-toggle>
                </div>

                <div class="toggle-item">
                  <div class="toggle-info">
                    <mat-icon>sms</mat-icon>
                    <div>
                      <span class="toggle-label">Notifications SMS</span>
                      <span class="toggle-desc">SMS pour événements importants</span>
                    </div>
                  </div>
                  <mat-slide-toggle [(ngModel)]="settings.enable_sms" color="primary"></mat-slide-toggle>
                </div>
              </div>
            </div>
          </mat-expansion-panel>

          <!-- Section: Sondages partagés -->
          <mat-expansion-panel>
            <mat-expansion-panel-header>
              <mat-panel-title>
                <mat-icon>share</mat-icon>
                Sondages partagés
              </mat-panel-title>
            </mat-expansion-panel-header>

            <div class="panel-content">
              <div class="toggles-grid">
                <div class="toggle-item">
                  <div class="toggle-info">
                    <mat-icon>sync</mat-icon>
                    <div>
                      <span class="toggle-label">Accès aux sondages partagés</span>
                      <span class="toggle-desc">Permettre l'accès aux sondages du tenant Master</span>
                    </div>
                  </div>
                  <mat-slide-toggle [(ngModel)]="settings.allow_shared_surveys" color="primary"></mat-slide-toggle>
                </div>

                <div class="toggle-item">
                  <div class="toggle-info">
                    <mat-icon>add_circle</mat-icon>
                    <div>
                      <span class="toggle-label">Création de sondages</span>
                      <span class="toggle-desc">Permettre au tenant de créer ses propres sondages</span>
                    </div>
                  </div>
                  <mat-slide-toggle [(ngModel)]="settings.can_create_surveys" color="primary"></mat-slide-toggle>
                </div>
              </div>
            </div>
          </mat-expansion-panel>

        </div>
      }

    </div>
  `,
  styleUrls: ['./tenant-settings-config.component.scss']
})
export class TenantSettingsConfigComponent implements OnInit, OnDestroy {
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

  // Settings model
  settings: Partial<TenantSettings> = {};

  // Available countries (Afrique de l'Ouest)
  availableCountries = [
    { id: 1, name: 'Sénégal', flag: '🇸🇳' },
    { id: 2, name: 'Côte d\'Ivoire', flag: '🇨🇮' },
    { id: 3, name: 'Mali', flag: '🇲🇱' },
    { id: 4, name: 'Burkina Faso', flag: '🇧🇫' },
    { id: 5, name: 'Guinée', flag: '🇬🇳' },
    { id: 6, name: 'Togo', flag: '🇹🇬' }
  ];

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
          if (tenant.settings) {
            this.settings = { ...tenant.settings };
          } else {
            this.initDefaultSettings();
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

  private initDefaultSettings(): void {
    this.settings = {
      default_language: 'fr',
      supported_languages: ['fr', 'en'],
      supported_countries: [1, 2, 3, 4, 5, 6],
      reward_system: 'both',
      points_to_xp_ratio: 10,
      allow_point_transfer: false,
      allow_shared_surveys: true,
      can_create_surveys: false,
      default_survey_reward: 50,
      require_profile_complete: true,
      registration_mode: 'open',
      require_phone_verify: true,
      require_email_verify: false,
      min_age: 18,
      enable_comments: true,
      enable_likes: true,
      enable_shares: true,
      enable_leaderboard: true,
      enable_push: true,
      enable_email: true,
      enable_sms: false
    };
  }

  isCountrySelected(countryId: number): boolean {
    return this.settings.supported_countries?.includes(countryId) || false;
  }

  toggleCountry(countryId: number): void {
    if (!this.settings.supported_countries) {
      this.settings.supported_countries = [];
    }

    const index = this.settings.supported_countries.indexOf(countryId);
    if (index > -1) {
      this.settings.supported_countries.splice(index, 1);
    } else {
      this.settings.supported_countries.push(countryId);
    }
  }

  saveSettings(): void {
    this.isSaving.set(true);

    this.tenantService.updateSettings(this.tenantId(), this.settings)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.showNotification('Paramètres enregistrés', 'success');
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
