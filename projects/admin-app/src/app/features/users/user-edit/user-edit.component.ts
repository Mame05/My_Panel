import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';

// ✅ Material Imports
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
import {ChangePasswordDto, UpdateUserDto, UpdateUserStatusDto, User, UsersService} from '@services/users';

// ✅ Services & Models - Vos vrais types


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
  private snackBar = inject(MatSnackBar);

  // ✅ Signals
  user = signal<User | null>(null);
  isLoading = signal(false);
  isSaving = signal(false);
  isNewUser = signal(false);

  // ✅ Forms séparés comme dans votre version
  personalInfoForm!: FormGroup;
  accountForm!: FormGroup;
  securityForm!: FormGroup;
  gamificationForm!: FormGroup;

  // ✅ Configuration
  userId!: number;

  countries = [
    { id: 1, name: 'Sénégal', flag: '🇸🇳' },
    { id: 2, name: 'Mali', flag: '🇲🇱' },
    { id: 3, name: 'Burkina Faso', flag: '🇧🇫' },
    { id: 4, name: 'Côte d\'Ivoire', flag: '🇨🇮' },
    { id: 5, name: 'Niger', flag: '🇳🇪' },
    { id: 6, name: 'Guinée', flag: '🇬🇳' },
    { id: 7, name: 'Mauritanie', flag: '🇲🇷' },
    { id: 8, name: 'Bénin', flag: '🇧🇯' },
    { id: 9, name: 'Togo', flag: '🇹🇬' },
    { id: 10, name: 'Gabon', flag: '🇬🇦' },
    { id: 11, name: 'Cameroun', flag: '🇨🇲' }
  ];

  roles = [
    { id: 1, key: 'admin', name: 'Administrateur', color: 'var(--error-color)', icon: 'admin_panel_settings' },
    { id: 2, key: 'moderator', name: 'Modérateur', color: 'var(--info-color)', icon: 'shield' },
    { id: 3, key: 'panelist', name: 'Panéliste', color: 'var(--primary-500)', icon: 'person' }
  ];

  statuses = [
    { value: 'active', label: 'Actif', icon: 'check_circle', color: 'var(--success-color)' },
    { value: 'inactive', label: 'Inactif', icon: 'pause_circle', color: 'var(--text-secondary)' },
    { value: 'suspended', label: 'Suspendu', icon: 'warning', color: 'var(--warning-color)' },
    { value: 'banned', label: 'Banni', icon: 'block', color: 'var(--error-color)' }
  ];

  ngOnInit(): void {
    this.initializeForms();
    this.checkRoute();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private checkRoute(): void {
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
      if (params['id'] === 'new') {
        this.isNewUser.set(true);
        this.setupNewUser();
      } else {
        this.userId = +params['id'];
        this.isNewUser.set(false);
        this.loadUserData();
      }
    });
  }

  private initializeForms(): void {
    // ✅ Formulaire informations personnelles
    this.personalInfoForm = this.fb.group({
      firstname: ['', [Validators.required, Validators.minLength(2)]],
      lastname: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.pattern(/^[0-9+\-\s]+$/)]],
      gender: [''],
      birth_date: [''],
      country_id: ['']
    });

    // ✅ Formulaire compte (pour création et édition)
    this.accountForm = this.fb.group({
      role_key: ['panelist', [Validators.required]],
      status: ['active']
    });

    // ✅ Formulaire sécurité (édition seulement)
    this.securityForm = this.fb.group({
      current_password: [''],
      new_password: ['', [Validators.minLength(8)]],
      confirm_password: ['']
    }, { validators: this.passwordMatchValidator });

    // ✅ Formulaire gamification (lecture seule)
    this.gamificationForm = this.fb.group({
      level: [{ value: 1, disabled: true }],
      xp: [{ value: 0, disabled: true }],
      total_points: [{ value: 0, disabled: true }],
      available_points: [{ value: 0, disabled: true }]
    });
  }

  private passwordMatchValidator(group: FormGroup): any {
    const newPassword = group.get('new_password')?.value;
    const confirmPassword = group.get('confirm_password')?.value;

    if (newPassword && confirmPassword && newPassword !== confirmPassword) {
      return { passwordMismatch: true };
    }
    return null;
  }

  private setupNewUser(): void {
    // Configuration par défaut pour un nouvel utilisateur
    this.accountForm.patchValue({
      role_key: 'panelist',
      status: 'active'
    });
  }

  private loadUserData(): void {
    this.isLoading.set(true);

    this.usersService.getUserById(this.userId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (user) => {
          this.user.set(user);
          this.populateForms(user);
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Erreur lors du chargement de l\'utilisateur:', error);
          this.showNotification('Erreur lors du chargement des données', 'error');
          this.isLoading.set(false);
          this.router.navigate(['/admin/users']);
        }
      });
  }

  private populateForms(user: User): void {
    // ✅ Remplir le formulaire informations personnelles
    let birthDate = null;
    if (user.birth_date) {
      try {
        birthDate = new Date(user.birth_date);
      } catch (error) {
        console.warn('Format de date invalide:', user.birth_date);
      }
    }

    this.personalInfoForm.patchValue({
      firstname: user.firstname || '',
      lastname: user.lastname || '',
      email: user.email || '',
      phone: user.phone || '',
      gender: user.gender || '',
      birth_date: birthDate,
      country_id: user.country?.id || ''
    });

    // ✅ Remplir le formulaire compte
    this.accountForm.patchValue({
      role_key: user.role?.key || 'panelist',
      status: user.status || 'active'
    });

    // ✅ Remplir le formulaire gamification
    this.gamificationForm.patchValue({
      level: user.level || 1,
      xp: user.xp || 0,
      total_points: user.total_points || 0,
      available_points: user.available_points || 0
    });
  }

  // ✅ Méthodes de sauvegarde séparées
  savePersonalInfo(): void {
    if (!this.personalInfoForm.valid) {
      this.markFormGroupTouched(this.personalInfoForm);
      return;
    }

    const formData = this.preparePersonalData();
    this.saveUser(formData);
  }

  saveAccountInfo(): void {
    if (!this.accountForm.valid) {
      this.markFormGroupTouched(this.accountForm);
      return;
    }

    if (this.isNewUser()) {
      this.showNotification('Le rôle sera défini lors de la création', 'info');
      return;
    }

    // Gérer le changement de statut séparément
    const currentStatus = this.user()?.status;
    const newStatus = this.accountForm.get('status')?.value;

    if (currentStatus !== newStatus) {
      this.changeUserStatus(newStatus);
    }

    // Note: Le changement de rôle nécessiterait un endpoint dédié
    this.showNotification('Le changement de rôle nécessite des permissions spéciales', 'info');
  }

  saveSecurityInfo(): void {
    if (!this.securityForm.valid) {
      this.markFormGroupTouched(this.securityForm);
      return;
    }

    const { new_password, current_password } = this.securityForm.value;

    if (new_password && current_password) {
      this.changePassword(current_password, new_password);
    }
  }

  // ✅ Actions spécialisées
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

      // Recharger les données
      if (this.user()) {
        const updatedUser = { ...this.user()!, status: newStatus as any };
        this.user.set(updatedUser);
      }
    } catch (error) {
      console.error('Erreur lors du changement de statut:', error);
      this.showNotification('Erreur lors du changement de statut', 'error');
    } finally {
      this.isSaving.set(false);
    }
  }

  private async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    if (!this.userId) return;

    this.isSaving.set(true);

    try {
      const passwordDto: ChangePasswordDto = {
        current_password: currentPassword,
        new_password: newPassword
      };

      await this.usersService.changeUserPassword(this.userId, passwordDto)
        .pipe(takeUntil(this.destroy$))
        .toPromise();

      this.showNotification('Mot de passe modifié avec succès', 'success');
      this.securityForm.reset();
    } catch (error) {
      console.error('Erreur lors du changement de mot de passe:', error);
      this.showNotification('Erreur lors du changement de mot de passe', 'error');
    } finally {
      this.isSaving.set(false);
    }
  }

  private preparePersonalData(): UpdateUserDto {
    const formValue = this.personalInfoForm.value;

    const data: UpdateUserDto = {
      firstname: formValue.firstname?.trim(),
      lastname: formValue.lastname?.trim(),
      email: formValue.email?.trim(),
      phone: formValue.phone?.trim() || undefined,
      gender: formValue.gender || undefined,
      country_id: formValue.country_id || undefined
    };

    // Date de naissance
    if (formValue.birth_date) {
      data.birth_date = formValue.birth_date.toISOString().split('T')[0];
    }

    return data;
  }

  private async saveUser(data: UpdateUserDto): Promise<void> {
    this.isSaving.set(true);

    try {
      if (this.isNewUser()) {
        // TODO: Implémenter la création d'utilisateur
        // const newUser = await this.usersService.createUser(data);
        console.log('Création utilisateur:', data);
        console.log('Rôle sélectionné:', this.accountForm.get('role_key')?.value);
        this.showNotification('Fonctionnalité de création en cours de développement', 'info');
      } else {
        await this.usersService.updateUser(this.userId, data)
          .pipe(takeUntil(this.destroy$))
          .toPromise();

        this.showNotification('Informations mises à jour avec succès', 'success');

        // Recharger les données
        this.loadUserData();
      }
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      this.showNotification('Erreur lors de la sauvegarde', 'error');
    } finally {
      this.isSaving.set(false);
    }
  }

  // ✅ Méthodes utilitaires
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

  getRoleInfo(roleKey: string) {
    return this.roles.find(r => r.key === roleKey);
  }

  getStatusInfo(statusValue: string) {
    return this.statuses.find(s => s.value === statusValue);
  }

  // ✅ Actions de navigation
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
      this.securityForm.dirty;
  }

  resetForm(formName: string): void {
    switch(formName) {
      case 'personal':
        if (this.user()) {
          this.populateForms(this.user()!);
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
      case 'security':
        this.securityForm.reset();
        break;
    }
  }

  // ✅ Notifications
  private showNotification(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    this.snackBar.open(message, 'Fermer', {
      duration: type === 'error' ? 5000 : 3000,
      panelClass: [`snack-${type}`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }
}
