import { CommonModule, Location } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule, MatLabel } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { AuthService } from 'shared-services/lib/auth/auth.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatLabel, MatIconModule, MatTooltipModule],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.scss'
})
export class ResetPassword {
  errorMessage = signal('');
  successMessage = signal('');
  isLoading = signal(false);
  showNewPassword = false;
  showConfirmPassword = false;
  showBackButton = true; // 👈 tu peux le passer à false pour cacher la flèche

  resetForm = this.fb.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)]],
    confirmPassword: ['', Validators.required]
  }, { validators: this.passwordsMatchValidator });

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private location: Location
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

    // ✅ Récupérer le numéro de téléphone depuis sessionStorage
    const phone = sessionStorage.getItem('resetPhone');
    if (!phone) {
      this.errorMessage.set("Numéro de téléphone introuvable. Veuillez refaire la demande de réinitialisation.");
      this.isLoading.set(false);
      return;
    }

    // ✅ Adapter les champs au format attendu par le backend
     const payload = {
      phone: phone,
      code: this.resetForm.get('code')?.value || '',
      newPassword: this.resetForm.get('newPassword')?.value || '',
      confirmPassword: this.resetForm.get('confirmPassword')?.value || ''
      };

    this.authService.resetPassword(payload).subscribe({
      next: (res: any) => {
        this.isLoading.set(false);
        this.successMessage.set(res.message || 'Mot de passe réinitialisé avec succès ! Vous pouvez maintenant vous connecter.');

        // ✅ Nettoyage du numéro une fois terminé
        sessionStorage.removeItem('resetPhone');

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
  togglePasswordVisibility(type: 'new' | 'confirm') {
  if (type === 'new') this.showNewPassword = !this.showNewPassword;
  else this.showConfirmPassword = !this.showConfirmPassword;
}

 goBack(): void {
  this.location.back();
}

}
