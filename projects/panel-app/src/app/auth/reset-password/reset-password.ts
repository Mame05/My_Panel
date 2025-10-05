import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule, MatLabel } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { AuthService } from 'shared-services/lib/auth/auth.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatLabel],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.scss'
})
export class ResetPassword {
   errorMessage = signal('');
  successMessage = signal('');
  isLoading = signal(false);

  resetForm = this.fb.group({
    resetCode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/)]],
    confirmPassword: ['', Validators.required]
  }, { validators: this.passwordsMatchValidator });

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {}

  passwordsMatchValidator(group: any) {
    const newPassword = group.get('newPassword')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return newPassword === confirmPassword ? null : { passwordsMismatch: true };
  }
   
  // ✅ Vérifie si l'utilisateur a commencé à saisir
  get hasStartedTyping() {
    const newPassword = this.resetForm.get('newPassword')?.value;
    return !!newPassword;
  }

   // ✅ Règles dynamiques selon la saisie
  get passwordRules() {
    const pwd = this.resetForm.get('newPassword')?.value || '';
    return {
      hasLower: /[a-z]/.test(pwd),
      hasUpper: /[A-Z]/.test(pwd),
      hasNumber: /\d/.test(pwd),
      hasSpecial: /[^A-Za-z0-9]/.test(pwd),
      hasLength: pwd.length >= 8,
    };
  }

   // ✅ Vérifie si tout est rempli correctement
  get allValid() {
    const rules = this.passwordRules;
    return Object.values(rules).every(Boolean);
  }


/*  Indication visuelle */
get passwordsMatch() {
    const newPassword = this.resetForm.get('newPassword')?.value || '';
    const confirmPassword = this.resetForm.get('confirmPassword')?.value || '';
    return newPassword && confirmPassword && newPassword === confirmPassword;
  }

  onSubmit() {
    if (this.resetForm.invalid) return;

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

     const payload = {
    resetCode: this.resetForm.get('resetCode')?.value || '',
    newPassword: this.resetForm.get('newPassword')?.value || '',
    confirmPassword: this.resetForm.get('confirmPassword')?.value || ''
    };

    this.authService.resetPassword(payload).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.successMessage.set('Mot de passe réinitialisé avec succès ! Vous pouvez maintenant vous connecter.');
        // Redirection après quelques secondes
        setTimeout(() => this.router.navigate(['/auth/login']), 3000);
      },
      error: (err) => {
        this.isLoading.set(false);
        console.error('❌ Erreur reset password', err);

        if (err.status === 400) {
          this.errorMessage.set(err.error?.message || 'Erreur de validation');
        } else if (err.status === 0) {
          this.errorMessage.set('Impossible de se connecter au serveur.');
        } else {
          this.errorMessage.set('Une erreur est survenue. Veuillez réessayer.');
        }
      }
    });
  }


}
