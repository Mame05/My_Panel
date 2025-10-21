// ================================================================
// COMPLETE PROFILE COMPONENT - SANS CHAMP PAYS (déjà sélectionné à l'inscription)
// projects/panel-app/src/app/features/profile/complete-profile.component.ts
// ================================================================

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '@services/auth/auth.service';
import {
  ReferenceDataService,
  Region,
  City,
  Profession,
  EducationLevel
} from '@services/reference-data/reference-data.service';

@Component({
  selector: 'panel-complete-profile',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatProgressSpinnerModule,
    MatSnackBarModule
  ],
  templateUrl: './complete-profile.component.html',
  styleUrls: ['./complete-profile.component.scss']
})
export class CompleteProfileComponent implements OnInit {
  profileForm!: FormGroup;
  loading = false;
  loadingData = true;

  // ID du pays de l'utilisateur (récupéré depuis le profil)
  userCountryId: number | null = null;
  userCountryName: string = '';

  // Listes de données
  regions: Region[] = [];
  cities: City[] = [];
  professions: Profession[] = [];
  educationLevels: EducationLevel[] = [];

  // Listes filtrées
  filteredRegions: Region[] = [];
  filteredCities: City[] = [];

  // Date max pour la date de naissance (18 ans minimum)
  maxDate = new Date();

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private referenceDataService: ReferenceDataService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {
    // Date max : il y a 18 ans
    this.maxDate.setFullYear(this.maxDate.getFullYear() - 18);
  }

  async ngOnInit() {
    this.initForm();
    await this.loadUserProfileAndData();
  }

  /**
   * Initialiser le formulaire SANS le champ pays
   */
  initForm() {
    this.profileForm = this.fb.group({
      region_id: [null, Validators.required],
      city_id: [null, Validators.required],
      profession_id: [null, Validators.required],
      education_level_id: [null, Validators.required],
      gender: ['', Validators.required],
      birth_date: [null, Validators.required]
    });

    // Écouter les changements de région pour filtrer les villes
    this.profileForm.get('region_id')?.valueChanges.subscribe(regionId => {
      this.onRegionChange(regionId);
    });
  }

  /**
   * Charger le profil utilisateur ET les données de référence
   */
  async loadUserProfileAndData() {
    this.loadingData = true;

    try {
      // 1. Récupérer le profil de l'utilisateur pour obtenir son country_id
      const userProfile = await this.authService.getProfile().toPromise();

      console.log('👤 USER PROFILE LOADED:', userProfile);

      if (!userProfile) {
        throw new Error('Impossible de charger le profil utilisateur');
      }

      // Vérifier si l'utilisateur a un pays
      if (!userProfile.country_id) {
        this.showError('Aucun pays associé à votre compte. Contactez le support.');
        this.loadingData = false;
        return;
      }

      this.userCountryId = userProfile.country_id;
      this.userCountryName = userProfile.country?.name || `Pays ${this.userCountryId}`;

      console.log('🌍 USER COUNTRY:', {
        id: this.userCountryId,
        name: this.userCountryName
      });

      // 2. Charger les données de référence en parallèle
      const [professions, educationLevels] = await Promise.all([
        this.referenceDataService.getProfessions().toPromise(),
        this.referenceDataService.getEducationLevels().toPromise()
      ]);

      this.professions = professions || [];
      this.educationLevels = educationLevels || [];

      console.log('✅ REFERENCE DATA LOADED:', {
        professions: this.professions.length,
        educationLevels: this.educationLevels.length
      });

      // 3. Charger les régions du pays de l'utilisateur
      await this.loadRegionsForUserCountry();

    } catch (error) {
      console.error('❌ ERROR LOADING DATA:', error);
      this.showError('Erreur lors du chargement des données');
    } finally {
      this.loadingData = false;
    }
  }

  /**
   * Charger les régions du pays de l'utilisateur
   */
  async loadRegionsForUserCountry() {
    if (!this.userCountryId) {
      console.error('❌ NO USER COUNTRY ID');
      return;
    }

    console.log('🗺️ LOADING REGIONS FOR COUNTRY:', this.userCountryId);

    try {
      const regions = await this.referenceDataService.getRegionsByCountry(this.userCountryId).toPromise();

      console.log('📦 RAW REGIONS RESPONSE:', regions);
      console.log('📦 RESPONSE TYPE:', typeof regions);
      console.log('📦 IS ARRAY:', Array.isArray(regions));

      this.regions = regions || [];
      this.filteredRegions = this.regions;

      console.log('✅ REGIONS LOADED:', this.filteredRegions.length);

      if (this.filteredRegions.length === 0) {
        console.warn('⚠️ NO REGIONS FOUND FOR COUNTRY:', this.userCountryId);
        this.showError(`Aucune région trouvée pour ${this.userCountryName}. Veuillez contacter le support.`);
      }

    } catch (error) {
      console.error('❌ ERROR LOADING REGIONS:', error);
      this.showError('Erreur lors du chargement des régions');
    }
  }

  /**
   * Changement de région → Charger les villes
   */
  async onRegionChange(regionId: number) {
    if (!regionId) {
      this.filteredCities = [];
      this.profileForm.patchValue({ city_id: null });
      return;
    }

    console.log('🏙️ REGION CHANGED:', regionId);

    try {
      const cities = await this.referenceDataService.getCitiesByRegion(regionId).toPromise();

      console.log('📦 RAW CITIES RESPONSE:', cities);

      this.cities = cities || [];
      this.filteredCities = this.cities;

      // Reset ville
      this.profileForm.patchValue({ city_id: null });

      console.log('✅ CITIES LOADED:', this.filteredCities.length);

      if (this.filteredCities.length === 0) {
        console.warn('⚠️ NO CITIES FOUND FOR REGION:', regionId);
      }

    } catch (error) {
      console.error('❌ ERROR LOADING CITIES:', error);
      this.showError('Erreur lors du chargement des villes');
    }
  }

  /**
   * Soumettre le formulaire
   */
  async onSubmit() {
    if (this.profileForm.invalid) {
      this.markFormGroupTouched(this.profileForm);
      this.showError('Veuillez remplir tous les champs obligatoires');
      return;
    }

    this.loading = true;

    try {
      const formData = this.profileForm.value;

      // ✅ CONVERTIR EN CAMELCASE POUR LE BACKEND
      const payload = {
        regionId: formData.region_id,
        cityId: formData.city_id,
        professionId: formData.profession_id,
        educationLevelId: formData.education_level_id,
        gender: formData.gender,
        birthDate: formData.birth_date ? new Date(formData.birth_date).toISOString().split('T')[0] : null
      };

      console.log('📤 SUBMITTING PROFILE:', payload);

      // Enregistrer via AuthService
      await this.authService.updateProfile(payload).toPromise();

      console.log('✅ PROFILE UPDATED SUCCESSFULLY');

      this.showSuccess('Profil complété avec succès !');

      // Attendre 1s puis rediriger vers home
      setTimeout(() => {
        this.router.navigate(['/home']);
      }, 1000);

    } catch (error: any) {
      console.error('❌ ERROR UPDATING PROFILE:', error);
      this.showError(error?.error?.message || 'Erreur lors de la mise à jour du profil');
    } finally {
      this.loading = false;
    }
  }

  /**
   * Marquer tous les champs comme touchés (pour afficher les erreurs)
   */
  private markFormGroupTouched(formGroup: FormGroup) {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();

      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  /**
   * Afficher un message de succès
   */
  showSuccess(message: string) {
    this.snackBar.open(message, 'Fermer', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['success-snackbar']
    });
  }

  /**
   * Afficher un message d'erreur
   */
  showError(message: string) {
    this.snackBar.open(message, 'Fermer', {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['error-snackbar']
    });
  }
}
