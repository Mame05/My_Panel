import { CommonModule, Location } from '@angular/common';
import { Component, OnInit, signal} from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule, MatLabel } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltip } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { ReferenceDataService } from 'shared-services';
import { AuthService } from 'shared-services/lib/auth/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatLabel, MatIconModule, MatTooltip],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.scss'
})
export class ForgotPassword implements OnInit {
  forgotForm: FormGroup;
  isLoading = signal(false);
  successMessage = signal('');
  errorMessage = signal('');
  countries: any[] = []; // ✅ Pays récupérés depuis le backend
  showBackButton = true; // 👈 tu peux le passer à false pour cacher la flèche

  
   constructor(private fb: FormBuilder, private authService: AuthService, private referenceDataService: ReferenceDataService, private router: Router, private location: Location) {
   this.forgotForm = this.fb.group({
    login: ['', [Validators.required, this.emailOrPhoneValidator.bind(this)]]
  });
}

ngOnInit(): void {
    this.loadCountries();
  }

   /** ✅ Charger les pays depuis le backend */
  loadCountries() {
    this.referenceDataService.getCountries().subscribe({
      next: (res: any[]) => {
        this.countries = res.map(c => ({
          ...c,
          phoneCode: c.code ? `+${c.code}` : ''
        }));
      },
      error: (err) => {
        console.error('Erreur lors du chargement des pays', err);
      }
    });
  }

 /** ✅ Validation dynamique : Email OU Téléphone selon indicatifs récupérés */
  emailOrPhoneValidator = (control: AbstractControl): ValidationErrors | null => {
    const value = control.value?.trim();
    if (!value) return null;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // ✅ Crée dynamiquement une regex à partir des codes pays reçus du backend
    const phonePrefixes = this.countries.map(c => c.code).filter(Boolean); // ex: ['221', '225', '229']
    const phoneRegex = new RegExp(`^\\+?(?:${phonePrefixes.join('|')})[67-9]\\d{7,8}$`);

    const isEmail = emailRegex.test(value);
    const isPhoneWithPrefix  = phoneRegex.test(value);

   // ✅ Vérifie si c’est un numéro sans indicatif
  const phoneWithoutPrefix = /^[67-9]\d{7,8}$/.test(value);

  if (isEmail) return null;
  if (isPhoneWithPrefix) return null;
  if (phoneWithoutPrefix) return { missingPrefix: true }; // ✅ message visible maintenant

  return { invalidLogin: true };
};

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
  /** ✅ Envoi du formulaire */
  onSubmit() {
    if (this.forgotForm.invalid) return;

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const loginValue = this.forgotForm.value.login.trim();

    this.authService.forgotPassword({ login: loginValue }).subscribe({
      next: (res) => {
        console.log('Success', res),
        this.isLoading.set(false);
        this.successMessage.set('Un code de réinitialisation a été envoyé à votre email/téléphone.');
        
        // ✅ On sauvegarde le numéro de téléphone dans sessionStorage
        // Seulement si c’est un téléphone (pas un email)
        if (!loginValue.includes('@')) {
          sessionStorage.setItem('resetPhone', loginValue.startsWith('+') ? loginValue : `+${loginValue}`);
        }

        // 🔥 Redirige vers reset-password en passant login dans l’URL
        this.router.navigate(['/reset-password-otp'], { queryParams: { login: loginValue  } });
      },
      error: (err) => {
        console.error('Erreur Forgot Password:', err);
        this.isLoading.set(false); // ✅ Remet à false pour réactiver le bouton
        this.errorMessage.set(err?.error?.message || 'Une erreur est survenue.');
      },
      complete: () => this.isLoading.set(false)
    });
  }

  goBack(): void {
  this.location.back();
}


}
