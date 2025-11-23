// user-edit.component.ts - VERSION COMPLÈTE

import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Subject, takeUntil, forkJoin } from 'rxjs';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatDividerModule } from '@angular/material/divider';
import { MatExpansionModule } from '@angular/material/expansion';

// Services
import {
  ChangePasswordDto,
  CreateUserDto,
  UpdateUserDto,
  UpdateUserStatusDto,
  User,
  UsersService
} from '@services/users';
import {
  ReferenceDataService,
  Country,
  Region,
  City
} from 'shared-services';
import { RbacService, Role } from 'shared-services';

// ✅ Interface étendue pour les rôles avec style
interface RoleWithStyle extends Role {
  icon: string;
  color: string;
}

// ✅ Interface étendue pour les pays avec flag
interface CountryWithFlag extends Country {
  flag: string;
}

@Component({
  selector: 'admin-user-edit',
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
    MatDatepickerModule,
    MatNativeDateModule,
    MatSlideToggleModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatDividerModule,
    MatExpansionModule
  ],
  templateUrl: './user-edit.component.html',
  styleUrls: ['./user-edit.component.scss']
})
export class UserEditComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  protected usersService = inject(UsersService);
  private referenceDataService = inject(ReferenceDataService);
  private rbacService = inject(RbacService);
  private snackBar = inject(MatSnackBar);

  // ════════════════════════════════════════════════════════════
  // SIGNALS
  // ════════════════════════════════════════════════════════════

  user = signal<User | null>(null);
  isLoading = signal(false);
  isSaving = signal(false);
  isNewUser = signal(false);

  // Données de référence depuis le backend
  countries = signal<CountryWithFlag[]>([]);
  regions = signal<Region[]>([]);
  cities = signal<City[]>([]);
  roles = signal<RoleWithStyle[]>([]);

  // Forms
  personalInfoForm!: FormGroup;
  accountForm!: FormGroup;
  passwordForm!: FormGroup;    // Pour la CRÉATION
  securityForm!: FormGroup;    // Pour l'ÉDITION (reset password)
  gamificationForm!: FormGroup;

  userId!: number;

  // Variables pour afficher/masquer les mots de passe
  hidePassword = true;
  hideConfirmPassword = true;

  // ════════════════════════════════════════════════════════════
  // CONFIGURATION STATIQUE
  // ════════════════════════════════════════════════════════════

  // Statuts disponibles
  statuses = [
    { value: 'active', label: 'Actif', icon: 'check_circle', color: 'var(--success-color)' },
    { value: 'inactive', label: 'Inactif', icon: 'pause_circle', color: 'var(--text-secondary)' },
    { value: 'suspended', label: 'Suspendu', icon: 'warning', color: 'var(--warning-color)' },
    { value: 'banned', label: 'Banni', icon: 'block', color: 'var(--error-color)' }
  ];

  // Mapping des icônes et couleurs pour les rôles
  private roleStyles: Record<string, { icon: string; color: string }> = {
    'super_admin': { icon: 'security', color: '#dc2626' },
    'admin': { icon: 'admin_panel_settings', color: '#ea580c' },
    'moderator': { icon: 'shield', color: '#2563eb' },
    'panelist': { icon: 'person', color: '#f97316' }
  };

  // Flags pour les pays
  private countryFlags: Record<string, string> = {
    'SN': '🇸🇳', 'ML': '🇲🇱', 'BF': '🇧🇫', 'CI': '🇨🇮',
    'NE': '🇳🇪', 'GN': '🇬🇳', 'MR': '🇲🇷', 'BJ': '🇧🇯',
    'TG': '🇹🇬', 'GA': '🇬🇦', 'CM': '🇨🇲'
  };

  // ════════════════════════════════════════════════════════════
  // LIFECYCLE
  // ════════════════════════════════════════════════════════════

  ngOnInit(): void {
    this.initializeForms();
    this.loadReferenceData();
    this.checkRoute();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ════════════════════════════════════════════════════════════
  // INITIALISATION DES FORMULAIRES
  // ════════════════════════════════════════════════════════════

  private initializeForms(): void {
    // Formulaire informations personnelles
    this.personalInfoForm = this.fb.group({
      firstname: ['', [Validators.required, Validators.minLength(2)]],
      lastname: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.pattern(/^[0-9+\-\s]+$/)]],
      gender: [''],
      birth_date: [null],
      country_id: [null],
      region_id: [null],
      city_id: [null]
    });

    // Formulaire compte
    this.accountForm = this.fb.group({
      role_id: [null, [Validators.required]],
      status: ['active']
    });

    // ✅ Formulaire mot de passe pour CRÉATION
    this.passwordForm = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirm_password: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });

    // ✅ Formulaire sécurité pour ÉDITION (reset password admin)
    this.securityForm = this.fb.group({
      new_password: ['', [Validators.required, Validators.minLength(8)]],
      confirm_password: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });

    // Formulaire gamification (lecture seule)
    this.gamificationForm = this.fb.group({
      level: [{ value: 1, disabled: true }],
      xp: [{ value: 0, disabled: true }],
      total_points: [{ value: 0, disabled: true }],
      available_points: [{ value: 0, disabled: true }]
    });
  }

  private passwordMatchValidator(group: FormGroup): any {
    const password = group.get('password')?.value || group.get('new_password')?.value;
    const confirmPassword = group.get('confirm_password')?.value;

    if (password && confirmPassword && password !== confirmPassword) {
      return { passwordMismatch: true };
    }
    return null;
  }

  // ════════════════════════════════════════════════════════════
  // CHARGEMENT DES DONNÉES DE RÉFÉRENCE
  // ════════════════════════════════════════════════════════════

  private loadReferenceData(): void {
    forkJoin({
      countries: this.referenceDataService.getCountries(true),
      roles: this.rbacService.getAllRoles()
    }).pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ countries, roles }) => {
          // Pays avec flags
          const countriesWithFlags: CountryWithFlag[] = countries.map(country => ({
            ...country,
            flag: this.getCountryFlag(country.code)
          }));
          this.countries.set(countriesWithFlags);

          // Rôles avec icônes et couleurs
          const rolesWithStyles: RoleWithStyle[] = roles
            .filter(role => role.is_active)
            .map(role => ({
              ...role,
              icon: this.roleStyles[role.key]?.icon || 'person',
              color: this.roleStyles[role.key]?.color || '#6b7280'
            }));
          this.roles.set(rolesWithStyles);

          console.log('✅ Données de référence chargées:', {
            countries: countriesWithFlags.length,
            roles: rolesWithStyles.length
          });

          // Si c'est une création, définir le rôle par défaut après chargement
          if (this.isNewUser()) {
            this.setupNewUser();
          }
        },
        error: (error) => {
          console.error('❌ Erreur chargement données de référence:', error);
          this.showNotification('Erreur lors du chargement des données', 'error');
        }
      });
  }

  /**
   * Charger les régions quand un pays est sélectionné
   */
  onCountryChange(countryId: number): void {
    // Réinitialiser
    this.regions.set([]);
    this.cities.set([]);
    this.personalInfoForm.patchValue({ region_id: null, city_id: null });

    if (!countryId) return;

    this.referenceDataService.getRegionsByCountry(countryId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (regions) => {
          this.regions.set(regions);
          console.log('✅ Régions chargées:', regions.length);
        },
        error: (error) => {
          console.error('❌ Erreur chargement régions:', error);
        }
      });
  }

  /**
   * Charger les villes quand une région est sélectionnée
   */
  onRegionChange(regionId: number): void {
    this.cities.set([]);
    this.personalInfoForm.patchValue({ city_id: null });

    if (!regionId) return;

    this.referenceDataService.getCitiesByRegion(regionId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (cities) => {
          this.cities.set(cities);
          console.log('✅ Villes chargées:', cities.length);
        },
        error: (error) => {
          console.error('❌ Erreur chargement villes:', error);
        }
      });
  }

  private getCountryFlag(code: string): string {
    return this.countryFlags[code] || '🌍';
  }

  // ════════════════════════════════════════════════════════════
  // ROUTE ET CHARGEMENT UTILISATEUR
  // ════════════════════════════════════════════════════════════

  private checkRoute(): void {
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const idParam = params['id'];

      console.log('🔍 Route param id:', idParam);

      // ✅ Vérifier si c'est une création
      if (!idParam || idParam === 'new') {
        console.log('✅ Mode création');
        this.isNewUser.set(true);
        this.isLoading.set(false);
        // setupNewUser sera appelé après le chargement des rôles
        return;
      }

      // ✅ Vérifier que c'est un nombre valide
      const parsedId = parseInt(idParam, 10);

      if (isNaN(parsedId) || parsedId <= 0) {
        console.error('❌ ID utilisateur invalide:', idParam);
        this.showNotification('ID utilisateur invalide', 'error');
        this.router.navigate(['/admin/users']);
        return;
      }

      console.log('✅ Mode édition, userId:', parsedId);
      this.userId = parsedId;
      this.isNewUser.set(false);
      this.loadUserData();
    });
  }

  private setupNewUser(): void {
    // Trouver le rôle panelist par défaut
    const panelistRole = this.roles().find(r => r.key === 'panelist');

    this.accountForm.patchValue({
      role_id: panelistRole?.id || null,
      status: 'active'
    });

    // Réinitialiser les formulaires
    this.personalInfoForm.reset();
    this.passwordForm.reset();

    console.log('✅ Nouveau utilisateur initialisé, rôle par défaut:', panelistRole?.name);
  }

  private loadUserData(): void {
    if (!this.userId || isNaN(this.userId)) {
      console.error('❌ userId invalide:', this.userId);
      this.showNotification('ID utilisateur invalide', 'error');
      this.goBack();
      return;
    }

    this.isLoading.set(true);

    this.usersService.getUserById(this.userId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (user) => {
          console.log('✅ User loaded:', user);
          this.user.set(user);
          this.populateForms(user);

          if (user.country?.id) {
            this.loadRegionsForUser(user);
          } else {
            this.isLoading.set(false);
          }
        },
        error: (error) => {
          console.error('❌ Erreur chargement utilisateur:', error);
          this.showNotification('Utilisateur non trouvé', 'error');
          this.isLoading.set(false);

          // ✅ Utiliser setTimeout pour éviter les problèmes de navigation
          setTimeout(() => {
            this.router.navigate(['/admin/users']);
          }, 100);
        }
      });
  }

  private loadRegionsForUser(user: User): void {
    if (!user.country?.id) {
      this.isLoading.set(false);
      return;
    }

    this.referenceDataService.getRegionsByCountry(user.country.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (regions) => {
          this.regions.set(regions);

          // Extraire region_id de l'utilisateur
          const regionId = (user as any).region?.id || (user as any).region_id;

          if (regionId) {
            this.personalInfoForm.patchValue({ region_id: regionId });
            this.loadCitiesForUser(regionId, user);
          } else {
            this.isLoading.set(false);
          }
        },
        error: () => {
          this.isLoading.set(false);
        }
      });
  }

  private loadCitiesForUser(regionId: number, user: User): void {
    this.referenceDataService.getCitiesByRegion(regionId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (cities) => {
          this.cities.set(cities);

          // Extraire city_id de l'utilisateur
          const cityId = (user as any).city_ref?.id || (user as any).city_id;

          if (cityId) {
            this.personalInfoForm.patchValue({ city_id: cityId });
          }

          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        }
      });
  }

  private populateForms(user: User): void {
    // Date de naissance
    let birthDate = null;
    if (user.birth_date) {
      try {
        birthDate = new Date(user.birth_date);
      } catch (error) {
        console.warn('Format de date invalide:', user.birth_date);
      }
    }

    // Formulaire personnel
    this.personalInfoForm.patchValue({
      firstname: user.firstname || '',
      lastname: user.lastname || '',
      email: user.email || '',
      phone: user.phone || '',
      gender: user.gender || '',
      birth_date: birthDate,
      country_id: user.country?.id || null
    });

    // Formulaire compte
    this.accountForm.patchValue({
      role_id: user.role?.id || null,
      status: user.status || 'active'
    });

    // Formulaire gamification
    this.gamificationForm.patchValue({
      level: user.level || 1,
      xp: user.xp || 0,
      total_points: user.total_points || 0,
      available_points: user.available_points || 0
    });
  }

  // ════════════════════════════════════════════════════════════
  // SAUVEGARDE
  // ════════════════════════════════════════════════════════════

  /**
   * ✅ Méthode principale de sauvegarde
   */
  savePersonalInfo(): void {
    // Valider le formulaire personnel
    if (!this.personalInfoForm.valid) {
      this.markFormGroupTouched(this.personalInfoForm);
      this.showNotification('Veuillez corriger les erreurs du formulaire', 'error');
      return;
    }

    // Valider le formulaire compte
    if (!this.accountForm.valid) {
      this.markFormGroupTouched(this.accountForm);
      this.showNotification('Veuillez sélectionner un rôle', 'error');
      return;
    }

    // ✅ Pour la CRÉATION, valider aussi le mot de passe
    if (this.isNewUser()) {
      if (!this.passwordForm.valid) {
        this.markFormGroupTouched(this.passwordForm);
        this.showNotification('Veuillez entrer un mot de passe valide (minimum 8 caractères)', 'error');
        return;
      }

      const { password, confirm_password } = this.passwordForm.value;
      if (password !== confirm_password) {
        this.showNotification('Les mots de passe ne correspondent pas', 'error');
        return;
      }

      // Créer l'utilisateur
      this.createNewUser();
    } else {
      // Mettre à jour l'utilisateur existant
      const formData = this.preparePersonalData();
      console.log('📤 Données à envoyer:', formData);
      this.saveUser(formData);
    }
  }

  /**
   * ✅ Créer un nouvel utilisateur
   */
  private async createNewUser(): Promise<void> {
    this.isSaving.set(true);

    try {
      const personalData = this.personalInfoForm.value;
      const accountData = this.accountForm.value;
      const passwordData = this.passwordForm.value;

      const createData: CreateUserDto = {
        firstname: personalData.firstname?.trim(),
        lastname: personalData.lastname?.trim(),
        email: personalData.email?.trim(),
        password: passwordData.password,
        roleId: accountData.role_id,
        status: accountData.status || 'active'
      };

      // Champs optionnels
      if (personalData.phone?.trim()) {
        createData.phone = personalData.phone.trim();
      }
      if (personalData.gender) {
        createData.gender = personalData.gender;
      }
      if (personalData.country_id) {
        createData.countryId = personalData.country_id;
      }
      if (personalData.region_id) {
        createData.regionId = personalData.region_id;
      }
      if (personalData.city_id) {
        createData.cityId = personalData.city_id;
      }

      // Date de naissance
      if (personalData.birth_date) {
        createData.birthDate = personalData.birth_date instanceof Date
          ? personalData.birth_date.toISOString().split('T')[0]
          : personalData.birth_date;
      }

      console.log('📤 Création utilisateur:', createData);

      const newUser = await this.usersService.createUser(createData)
        .pipe(takeUntil(this.destroy$))
        .toPromise();

      this.showNotification('Utilisateur créé avec succès', 'success');

      // Rediriger vers la page d'édition du nouvel utilisateur
      if (newUser?.id) {
        this.router.navigate(['/admin/users', newUser.id]);
      } else {
        this.router.navigate(['/admin/users']);
      }

    } catch (error: any) {
      console.error('❌ Erreur création utilisateur:', error);
      const message = error?.error?.message || 'Erreur lors de la création de l\'utilisateur';
      this.showNotification(message, 'error');
    } finally {
      this.isSaving.set(false);
    }
  }

  /**
   * Sauvegarder les informations du compte (rôle, statut)
   */
  saveAccountInfo(): void {
    if (!this.accountForm.valid) {
      this.markFormGroupTouched(this.accountForm);
      return;
    }

    if (this.isNewUser()) {
      this.showNotification('Le rôle sera défini lors de la création', 'info');
      return;
    }

    const currentStatus = this.user()?.status;
    const newStatus = this.accountForm.get('status')?.value;
    const currentRoleId = this.user()?.role?.id;
    const newRoleId = this.accountForm.get('role_id')?.value;

    let hasChanges = false;

    // Changement de statut
    if (currentStatus !== newStatus) {
      this.changeUserStatus(newStatus);
      hasChanges = true;
    }

    // Changement de rôle
    if (currentRoleId !== newRoleId) {
      this.changeUserRole(newRoleId);
      hasChanges = true;
    }

    if (!hasChanges) {
      this.showNotification('Aucune modification détectée', 'info');
    }
  }

  /**
   * ✅ Réinitialiser le mot de passe (Édition)
   */
  saveSecurityInfo(): void {
    if (!this.securityForm.valid) {
      this.markFormGroupTouched(this.securityForm);
      return;
    }

    const { new_password, confirm_password } = this.securityForm.value;

    if (new_password !== confirm_password) {
      this.showNotification('Les mots de passe ne correspondent pas', 'error');
      return;
    }

    this.resetUserPassword(new_password);
  }

  // Préparer les données avec camelCase pour le backend
  private preparePersonalData(): UpdateUserDto {
    const formValue = this.personalInfoForm.value;

    const data: UpdateUserDto = {};

    // Champs texte
    if (formValue.firstname?.trim()) data.firstname = formValue.firstname.trim();
    if (formValue.lastname?.trim()) data.lastname = formValue.lastname.trim();
    if (formValue.email?.trim()) data.email = formValue.email.trim();
    if (formValue.phone?.trim()) data.phone = formValue.phone.trim();
    if (formValue.gender) data.gender = formValue.gender;

    // Date de naissance - camelCase
    if (formValue.birth_date) {
      data.birthDate = formValue.birth_date instanceof Date
        ? formValue.birth_date.toISOString().split('T')[0]
        : formValue.birth_date;
    }

    // IDs - camelCase
    if (formValue.country_id) data.countryId = formValue.country_id;
    if (formValue.region_id) data.regionId = formValue.region_id;
    if (formValue.city_id) data.cityId = formValue.city_id;

    return data;
  }

  private async saveUser(data: UpdateUserDto): Promise<void> {
    this.isSaving.set(true);

    try {
      await this.usersService.updateUser(this.userId, data)
        .pipe(takeUntil(this.destroy$))
        .toPromise();

      this.showNotification('Informations mises à jour avec succès', 'success');
      this.loadUserData();
    } catch (error: any) {
      console.error('❌ Erreur sauvegarde:', error);
      const message = error?.error?.message || 'Erreur lors de la sauvegarde';
      this.showNotification(message, 'error');
    } finally {
      this.isSaving.set(false);
    }
  }

  private async changeUserStatus(newStatus: string): Promise<void> {
    if (!this.userId) return;

    this.isSaving.set(true);

    try {
      const statusDto: UpdateUserStatusDto = {
        status: newStatus as any,
        reason: 'Changement depuis l\'interface admin'
      };

      await this.usersService.updateUserStatus(this.userId, statusDto)
        .pipe(takeUntil(this.destroy$))
        .toPromise();

      this.showNotification('Statut mis à jour avec succès', 'success');

      if (this.user()) {
        this.user.set({ ...this.user()!, status: newStatus as any });
      }
    } catch (error: any) {
      console.error('❌ Erreur changement statut:', error);
      this.showNotification(error?.error?.message || 'Erreur lors du changement de statut', 'error');
    } finally {
      this.isSaving.set(false);
    }
  }

  private async changeUserRole(newRoleId: number): Promise<void> {
    if (!this.userId || !newRoleId) return;

    this.isSaving.set(true);

    try {
      await this.rbacService.assignRoleToUser(this.userId, newRoleId)
        .pipe(takeUntil(this.destroy$))
        .toPromise();

      this.showNotification('Rôle mis à jour avec succès', 'success');
      this.loadUserData();
    } catch (error: any) {
      console.error('❌ Erreur changement rôle:', error);
      this.showNotification(error?.error?.message || 'Erreur lors du changement de rôle', 'error');
    } finally {
      this.isSaving.set(false);
    }
  }

  /**
   * ✅ Réinitialiser le mot de passe (Admin)
   */
  private async resetUserPassword(newPassword: string): Promise<void> {
    if (!this.userId) return;

    this.isSaving.set(true);

    try {
      await this.usersService.adminResetPassword(this.userId, newPassword)
        .pipe(takeUntil(this.destroy$))
        .toPromise();

      this.showNotification('Mot de passe réinitialisé avec succès', 'success');
      this.securityForm.reset();
    } catch (error: any) {
      console.error('❌ Erreur reset mot de passe:', error);
      this.showNotification(
        error?.error?.message || 'Erreur lors de la réinitialisation du mot de passe',
        'error'
      );
    } finally {
      this.isSaving.set(false);
    }
  }

  // ════════════════════════════════════════════════════════════
  // UTILITAIRES
  // ════════════════════════════════════════════════════════════

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  getUserAvatarGradient(user: User): string {
    const gradients = [
      'linear-gradient(135deg, var(--primary-500) 0%, var(--primary-600) 100%)',
      'linear-gradient(135deg, var(--success-color) 0%, #059669 100%)',
      'linear-gradient(135deg, var(--info-color) 0%, #2563eb 100%)',
      'linear-gradient(135deg, var(--warning-color) 0%, #d97706 100%)',
      'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)'
    ];
    return gradients[user.id % gradients.length];
  }

  getInitials(user: User): string {
    return this.usersService.getInitials(user);
  }

  getRoleInfo(roleId: number): RoleWithStyle | undefined {
    return this.roles().find(r => r.id === roleId);
  }

  getStatusInfo(statusValue: string) {
    return this.statuses.find(s => s.value === statusValue);
  }

  // ════════════════════════════════════════════════════════════
  // NAVIGATION
  // ════════════════════════════════════════════════════════════

  cancel(): void {
    if (this.hasUnsavedChanges()) {
      if (!confirm('Vous avez des modifications non enregistrées. Voulez-vous vraiment quitter ?')) {
        return;
      }
    }
    this.goBack();
  }

  goBack(): void {
    this.router.navigate(['/admin/users']);
  }

  hasUnsavedChanges(): boolean {
    return this.personalInfoForm.dirty ||
      this.accountForm.dirty ||
      this.passwordForm?.dirty ||
      this.securityForm?.dirty;
  }

  resetForm(formName: string): void {
    switch (formName) {
      case 'personal':
        if (this.user()) {
          this.populateForms(this.user()!);
          if (this.user()?.country?.id) {
            this.loadRegionsForUser(this.user()!);
          }
        } else {
          this.personalInfoForm.reset();
        }
        break;
      case 'account':
        if (this.user()) {
          this.populateForms(this.user()!);
        } else {
          this.accountForm.reset();
          this.setupNewUser();
        }
        break;
      case 'password':
        this.passwordForm.reset();
        break;
      case 'security':
        this.securityForm.reset();
        break;
    }
  }

  // ════════════════════════════════════════════════════════════
  // NOTIFICATIONS
  // ════════════════════════════════════════════════════════════

  private showNotification(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    this.snackBar.open(message, 'Fermer', {
      duration: type === 'error' ? 5000 : 3000,
      panelClass: [`snack-${type}`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }
}
