import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthService } from '@services/auth/auth.service';

@Component({
  selector: 'panel-change-password-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatProgressBarModule
  ],
  templateUrl: './change-password-dialog.component.html',
  styleUrls: ['./change-password-dialog.component.scss']
})
export class ChangePasswordDialogComponent implements OnInit {
  passwordForm!: FormGroup;
  loading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  hideCurrentPassword = true;
  hideNewPassword = true;
  hideConfirmPassword = true;

  passwordStrength = {
    value: 0,
    label: 'Faible',
    level: 'weak',
    color: 'warn' as 'primary' | 'accent' | 'warn'
  };

  requirements = {
    minLength: false,
    hasUpperCase: false,
    hasLowerCase: false,
    hasNumber: false,
    hasSpecialChar: false
  };

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    public dialogRef: MatDialogRef<ChangePasswordDialogComponent>
  ) {}

  ngOnInit() {
    this.initForm();
  }

  /**
   * Initialiser le formulaire
   */
  private initForm() {
    this.passwordForm = this.fb.group({
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
      ]],
      confirmPassword: ['', [Validators.required]]
    }, {
      validators: this.passwordMatchValidator
    });

    // Observer les changements du nouveau mot de passe
    this.passwordForm.get('newPassword')?.valueChanges.subscribe(() => {
      this.checkPasswordStrength();
    });
  }

  /**
   * Validator personnalisé pour vérifier que les mots de passe correspondent
   */
  private passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const newPassword = control.get('newPassword');
    const confirmPassword = control.get('confirmPassword');

    if (!newPassword || !confirmPassword) {
      return null;
    }

    if (confirmPassword.value === '') {
      return null;
    }

    if (newPassword.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }

    // Effacer l'erreur si les mots de passe correspondent
    if (confirmPassword.hasError('passwordMismatch')) {
      confirmPassword.setErrors(null);
    }

    return null;
  }

  /**
   * Vérifier la force du mot de passe
   */
  checkPasswordStrength() {
    const password = this.passwordForm.get('newPassword')?.value || '';

    // Mettre à jour les requirements
    this.requirements = {
      minLength: password.length >= 8,
      hasUpperCase: /[A-Z]/.test(password),
      hasLowerCase: /[a-z]/.test(password),
      hasNumber: /\d/.test(password),
      hasSpecialChar: /[!@#$%^&*(),.?":{}|<>_\-+=~`[\]\\;'/]/.test(password)
    };

    // Calculer la force (0-100)
    let strength = 0;

    // Critères de base (20 points chacun)
    if (this.requirements.minLength) strength += 20;
    if (this.requirements.hasUpperCase) strength += 20;
    if (this.requirements.hasLowerCase) strength += 20;
    if (this.requirements.hasNumber) strength += 20;

    // Bonus pour caractères spéciaux (20 points)
    if (this.requirements.hasSpecialChar) strength += 20;

    // Bonus pour la longueur supplémentaire
    if (password.length >= 12) strength = Math.min(100, strength + 10);
    if (password.length >= 16) strength = Math.min(100, strength + 10);

    // Déterminer le niveau
    let label = 'Faible';
    let level = 'weak';
    let color: 'primary' | 'accent' | 'warn' = 'warn';

    if (strength >= 80) {
      label = 'Très Fort';
      level = 'strong';
      color = 'primary';
    } else if (strength >= 60) {
      label = 'Fort';
      level = 'strong';
      color = 'primary';
    } else if (strength >= 40) {
      label = 'Moyen';
      level = 'medium';
      color = 'accent';
    }

    this.passwordStrength = {
      value: strength,
      label,
      level,
      color
    };
  }

  /**
   * Changer le mot de passe
   */
  async changePassword() {
    if (this.passwordForm.invalid) {
      this.markFormGroupTouched(this.passwordForm);
      return;
    }

    this.loading = true;
    this.errorMessage = null;
    this.successMessage = null;

    try {
      const { currentPassword, newPassword } = this.passwordForm.value;

      // ✅ CORRECTION: Utiliser le format camelCase attendu par le backend
      await this.authService.changePassword({
        currentPassword: currentPassword,  // ✅ camelCase
        newPassword: newPassword,          // ✅ camelCase
        confirmPassword: newPassword       // ✅ Confirmation
      }).toPromise();

      console.log('✅ PASSWORD CHANGED SUCCESSFULLY');

      // Afficher message de succès
      this.successMessage = 'Mot de passe modifié avec succès !';

      // Fermer le dialog après 1.5 secondes
      setTimeout(() => {
        this.dialogRef.close({ success: true });
      }, 1500);

    } catch (error: any) {
      console.error('❌ ERROR CHANGING PASSWORD:', error);

      // Gestion des erreurs spécifiques
      if (error?.status === 400) {
        if (error?.error?.message?.includes('incorrect') ||
          error?.error?.message?.includes('actuel')) {
          this.errorMessage = 'Mot de passe actuel incorrect';
        } else if (error?.error?.message?.includes('même') ||
          error?.error?.message?.includes('identique')) {
          this.errorMessage = 'Le nouveau mot de passe doit être différent de l\'ancien';
        } else {
          this.errorMessage = error?.error?.message || 'Données invalides';
        }
      } else if (error?.status === 401) {
        this.errorMessage = 'Session expirée. Veuillez vous reconnecter.';
      } else {
        this.errorMessage = 'Une erreur est survenue. Veuillez réessayer.';
      }
    } finally {
      this.loading = false;
    }
  }

  /**
   * Annuler et fermer le dialog
   */
  cancel() {
    this.dialogRef.close({ success: false });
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
   * Vérifier si tous les requirements sont remplis
   */
  get allRequirementsMet(): boolean {
    return Object.values(this.requirements).every(req => req === true);
  }
}
