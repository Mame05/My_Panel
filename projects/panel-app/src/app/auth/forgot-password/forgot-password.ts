import { CommonModule } from '@angular/common';
import { Component, signal} from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule, MatLabel } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { AuthService } from 'shared-services/lib/auth/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatLabel],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.scss'
})
export class ForgotPassword {
  forgotForm: FormGroup;
  isLoading = signal(false);
  successMessage = signal('');
  errorMessage = signal('');

  
   constructor(private fb: FormBuilder, private authService: AuthService, private router: Router) {
   this.forgotForm = this.fb.group({
    login: ['', [Validators.required, this.emailOrPhoneValidator]]
  });
}

/** ✅ Validation personnalisée : Email OU Téléphone (multi-pays Afrique de l’Ouest) */
  emailOrPhoneValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value?.trim();
    if (!value) return null;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^(?:\+?(221|228|225|226|229|223))?[67-9]\d{7,8}$/;

    const isEmail = emailRegex.test(value);
    const isPhone = phoneRegex.test(value);

    return isEmail || isPhone ? null : { invalidLogin: true };
  }

  /** Raccourci pour le champ */
  get loginField() {
    return this.forgotForm.get('login');
  }
  

  /** ✅ Affichage d'erreur dynamique */
  showError(control: AbstractControl | null, errorType: string): boolean {
    if (!control) return false;
    const value = control.value?.trim();
    // On n'affiche pas tant que l'utilisateur n'a rien saisi
    if (!value) return false;
    // On affiche seulement si la valeur est invalide et que le champ est touché ou modifié
    return control.hasError(errorType) && (control.dirty || control.touched);
  }
  onSubmit() {
    if (this.forgotForm.invalid) return;
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.authService.forgotPassword(this.forgotForm.value).subscribe({
      next: res => {
        console.log('Success', res),
        this.successMessage.set('Un code de réinitialisation a été envoyé à votre email/téléphone.');
        // 🔥 Redirige vers reset-password en passant login dans l’URL
        this.router.navigate(['/reset-password'], { queryParams: { login: this.forgotForm.value.login } });
      },
      error: (err) => {
        this.errorMessage.set(err?.error?.message || 'Une erreur est survenue.');
      },
      complete: () => this.isLoading.set(false)
    });
  }


}
