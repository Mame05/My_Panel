import { CommonModule } from "@angular/common";
import { Component, OnInit, signal } from "@angular/core";
import { AbstractControl, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from "@angular/forms";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatOptionModule } from "@angular/material/core";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { Router } from "@angular/router";
import { ReferenceDataService } from "shared-services/lib/reference-data/reference-data.service";
import { AuthService } from "shared-services/lib/auth/auth.service";
import Swal from 'sweetalert2';
import { GeoService } from "shared-services/lib/auth/geo.service";


@Component({
  selector: 'panel-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, MatInputModule,
    MatCheckboxModule, MatOptionModule, MatSelectModule
  ],
  template: ` 
  <div class="register-page">

  <!-- Logo -->
  <div class="header">
    <img src="/images/logo_panel_orange.png" alt="Logo" class="logo" />
  </div>

  <!-- Message de chargement -->
  <div *ngIf="isGeoLoading" class="loading-message">
    <p>Vérification de votre pays...</p>
  </div>

  <!-- Quand la détection est terminée -->
  <div *ngIf="!isGeoLoading">
    <div *ngIf="countryAllowed; else notAllowed">
    <!-- Slogan -->
    <p class="slogan">Participez, donnez votre avis et influencez l'avenir ✨</p>
    
    <!-- Si le pays est autorisé -->
    
    <!-- Carte d'inscription -->
    <div class="register-card animate">
      <h2 class="title">Créer un compte</h2>
      <p class="subtitle">Rejoignez notre communauté de participants et soyez récompensé 🎁</p>

      <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" novalidate>

        <div class="form-row">
          <div class="form-group">
            <label>Prénom</label>
            <input type="text" formControlName="firstname" 
                 placeholder="Ex: Amadou" 
                 [class.input-error]="firstnameInvalid" />
            <div *ngIf="firstnameInvalid" class="error-message">
              {{ getFirstnameError() }}
            </div>
          </div>
          <div class="form-group">
            <label>Nom</label>
            <input type="text" formControlName="lastname" 
                 placeholder="Ex: Diallo" 
                 [class.input-error]="lastnameInvalid" />
            <div *ngIf="lastnameInvalid" class="error-message">
              {{ getLastnameError() }}
            </div>
          </div>
        </div>

        <div class="form-group">
          <label>Email</label>
          <input type="email" formControlName="email" 
               placeholder="exemple@email.com" 
               [class.input-error]="emailInvalid" />
          <div *ngIf="emailInvalid" class="error-message">
            {{ getEmailError() }}
          </div>
        </div>

        <!-- Champ téléphone combiné -->
        <div class="form-group phone-combined">
          <label>Téléphone</label>
          <div class="phone-input-wrapper" [class.input-error]="phoneNumberInvalid || phoneCodeMismatch">
            <div class="phone-code-wrapper">
              <select formControlName="phoneCode">
                <option *ngFor="let c of countries" [value]="c.phoneCode">
                  {{ c.short_name }} {{ c.phoneCode }}
                </option>
              </select>
              <span class="arrow">&#9662;</span>
            </div>
            <input type="text" formControlName="phoneNumber" 
                 placeholder="771234567" />
          </div>
          <!-- message d'erreur indicatif -->
          <div *ngIf="phoneCodeMismatch" class="error-message">
            L'indicatif téléphonique ne correspond pas au pays sélectionné.
          </div>
          <div *ngIf="phoneNumberInvalid && !phoneCodeMismatch" class="error-message">
            {{ getPhoneNumberError() }}
          </div>
        </div>

        <div class="form-group password-group">
          <label for="password">Mot de passe</label>
          <div class="input-wrapper">
            <input id="password" [type]="showPassword ? 'text' : 'password'"
              formControlName="password" 
              placeholder="Minimum 8 caractères" 
              [class.input-error]="passwordInvalid"/>
            <button type="button" class="toggle-password" (click)="showPassword = !showPassword" 
                  aria-label="Afficher / masquer mot de passe">
              <svg *ngIf="!showPassword" width="20" height="20" viewBox="0 0 24 24" fill="none" 
                 stroke="currentColor" stroke-width="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
              <svg *ngIf="showPassword" width="20" height="20" viewBox="0 0 24 24" fill="none" 
                 stroke="currentColor" stroke-width="2">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                <line x1="1" y1="1" x2="23" y2="23"></line>
              </svg>
            </button>
          </div>
          <div *ngIf="passwordInvalid" class="error-message">
            {{ getPasswordError() }}
          </div>
        </div>

        <div class="form-group password-group">
          <label for="confirmPassword">Confirmation mot de passe</label>
          <div class="input-wrapper">
            <input id="confirmPassword" [type]="showConfirmPassword ? 'text' : 'password'"
               formControlName="confirmPassword" 
               placeholder="Retapez votre mot de passe" 
               [class.input-error]="confirmPasswordInvalid || passwordMismatchError"/>
            <button type="button" class="toggle-password" (click)="showConfirmPassword = !showConfirmPassword" 
                  aria-label="Afficher / masquer confirmation mot de passe">
              <svg *ngIf="!showConfirmPassword" width="20" height="20" viewBox="0 0 24 24" fill="none" 
                 stroke="currentColor" stroke-width="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
              <svg *ngIf="showConfirmPassword" width="20" height="20" viewBox="0 0 24 24" fill="none" 
                 stroke="currentColor" stroke-width="2">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                <line x1="1" y1="1" x2="23" y2="23"></line>
              </svg>
            </button>
          </div>
          <div *ngIf="confirmPasswordInvalid || passwordMismatchError" class="error-message">
            {{ getConfirmPasswordError() }}
          </div>
        </div>

        <div class="form-group country-select">
          <label>Pays</label>
          <div class="select-wrapper">
            <select formControlName="countryId" [class.input-error]="countryInvalid">
              <option value="" disabled hidden>Sélectionner votre pays</option>
              <option *ngFor="let c of countries" [value]="c.id">
                {{ c.name }}
              </option>
            </select>
            <span class="arrow">&#9662;</span>
          </div>
          <div *ngIf="countryInvalid" class="error-message">
            {{ getCountryError() }}
          </div>
        </div>

        <div class="form-group">
          <label>Code parrainage <span class="optional">(optionnel)</span></label>
          <input type="text" formControlName="referralCode" 
               placeholder="Entrez le code si vous en avez un" />
        </div>

        <div class="form-check">
          <input type="checkbox" formControlName="acceptTerms" id="acceptTerms" 
               [class.checkbox-error]="termsInvalid"/>
          <label for="acceptTerms">J'accepte les conditions d'utilisation</label>
        </div>
        <div *ngIf="termsInvalid" class="error-message">
          Vous devez accepter les conditions d'utilisation
        </div>

        <button type="submit" [disabled]="isLoading()">
          {{ isLoading() ? 'Inscription...' : 'S’inscrire' }}
        </button>
      </form>

      <p class="login-link">
        Déjà membre ? <a href="/login">Connectez-vous</a>
      </p>
    </div>
  </div>
  </div>

  <!-- Si pays non autorisé -->
  <ng-template #notAllowed>
    <div class="blocked-message">
      <h2>Accès restreint 🚫</h2>
      <p>La plateforme n’est pas encore disponible dans votre pays.</p>
      <p><strong>Pays détecté :</strong> {{ countryDetected || 'Inconnu' }}</p>
    </div>
  </ng-template>

</div>


 `,
  styleUrls: ['./register.component.scss']
})

export class RegisterComponent implements OnInit {
  registerForm!: FormGroup;
  isLoading = signal(false);
  errorMessage = signal('');
  showPassword: boolean = false;
  showConfirmPassword: boolean = false;
  countries: any[] = [];
  // Variables pour la géolocalisation
  allowedCountries = ['SN', 'ML', 'CI', 'BF', 'TG', 'BJ']; // ex : Sénégal, Mali, Côte d’Ivoire
  countryDetected: string | null = null;
  countryAllowed : boolean | null = null;
  isGeoLoading = true;

  genders = ['male', 'female', 'other'];

  constructor(private fb: FormBuilder, private authService: AuthService, private referencedataService: ReferenceDataService, private router: Router, private geoService: GeoService) {}

  
  ngOnInit(): void {
    this.loadCountries();

    this.registerForm = this.fb.group({
      firstname: ['', [Validators.required, Validators.maxLength(100)]],
      lastname: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      phoneCode: ['',Validators.required], 
      phoneNumber: ['', [Validators.pattern(/^\+?[1-9]\d{7,14}$/)]], 
      password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)]],
      confirmPassword: ['', Validators.required],
      countryId: ['', Validators.required],
      referralCode: ['', Validators.maxLength(20)],
      acceptTerms: [false, Validators.requiredTrue]
    }, { 
      validators: [this.passwordsMatch , this.phoneCodeValidator]
    });

    // Détecter automatiquement le pays de l'utilisateur via IP
  this.geoService.getUserCountry().subscribe({
    next: (res: any) => {
      // 🌍 certains services renvoient 'country_code' au lieu de 'country'
      this.countryDetected = res.country_code || res.country || null;  

      this.countryAllowed = this.allowedCountries.includes(this.countryDetected ?? '');
      this.isGeoLoading = false; // ✅ on arrête le chargement


      if (!this.countryAllowed) {
        // désactiver tout le formulaire si pays non supporté
        this.registerForm.disable();
      } else {
      this.registerForm.enable(); // au cas où il aurait été désactivé avant
     }
    },
    error: (err) => {
      console.error('Erreur détection IP', err);
      this.countryAllowed = false;
      this.isGeoLoading = false;
      this.registerForm.disable();
    }
  });

    // Met à jour automatiquement phoneCode quand le pays change
    this.registerForm.get('countryId')?.valueChanges.subscribe(countryId => {
      const selectedCountry = this.countries.find(c => c.id == countryId);
      if (selectedCountry) {
        this.registerForm.patchValue({
        phoneCode: selectedCountry.phoneCode  // <- on commente cette partie
      });
    }
  });

  }

  loadCountries() {
  this.referencedataService.getCountries().subscribe({
    next: (res: any[]) => {
       // Pour chaque pays, on ajoute phoneCode avec le "+"
      this.countries = res.map(c => ({
        ...c,
        phoneCode: c.code ? `+${c.code}` : ''
      }));
      //this.countries = res;

      // ✅ Définir par défaut le phoneCode du Sénégal par exemple
      const senegal = this.countries.find(c => c.name === 'Sénégal');
      if (senegal) {
        this.registerForm.patchValue({
          phoneCode: senegal.phoneCode
        });
      }
    },
    error: (err) => {
      console.error('Erreur lors du chargement des pays', err);
    }
  });
}


  // Validation pour vérifier que password et confirmPassword sont identiques
  passwordsMatch(form: FormGroup) {
    const pass = form.get('password')?.value;
    const confirm = form.get('confirmPassword')?.value;
    return pass === confirm ? null : { passwordMismatch: true };
  }

  get f() {
  return this.registerForm.controls;
}

// Getters pour vérifier si un champ a été touché et est invalide
get firstnameInvalid(): boolean {
  return this.f['firstname'].invalid && (this.f['firstname'].dirty || this.f['firstname'].touched);
}

get lastnameInvalid(): boolean {
  return this.f['lastname'].invalid && (this.f['lastname'].dirty || this.f['lastname'].touched);
}

get emailInvalid(): boolean {
  return this.f['email'].invalid && (this.f['email'].dirty || this.f['email'].touched);
}

get phoneNumberInvalid(): boolean {
  return this.f['phoneNumber'].invalid && (this.f['phoneNumber'].dirty || this.f['phoneNumber'].touched);
}

get passwordInvalid(): boolean {
  return this.f['password'].invalid && (this.f['password'].dirty || this.f['password'].touched);
}

get confirmPasswordInvalid(): boolean {
  return this.f['confirmPassword'].invalid && (this.f['confirmPassword'].dirty || this.f['confirmPassword'].touched);
}

get passwordMismatchError(): boolean {
  return this.registerForm.errors?.['passwordMismatch'] && 
         (this.f['confirmPassword'].dirty || this.f['confirmPassword'].touched);
}

get countryInvalid(): boolean {
  return this.f['countryId'].invalid && (this.f['countryId'].dirty || this.f['countryId'].touched);
}

get termsInvalid(): boolean {
  return this.f['acceptTerms'].invalid && (this.f['acceptTerms'].dirty || this.f['acceptTerms'].touched);
}

// 2. Méthodes pour obtenir les messages d'erreur spécifiques

getFirstnameError(): string {
  if (this.f['firstname'].hasError('required')) {
    return 'Le prénom est requis';
  }
  if (this.f['firstname'].hasError('maxlength')) {
    return 'Le prénom ne peut pas dépasser 100 caractères';
  }
  return '';
}

getLastnameError(): string {
  if (this.f['lastname'].hasError('required')) {
    return 'Le nom est requis';
  }
  if (this.f['lastname'].hasError('maxlength')) {
    return 'Le nom ne peut pas dépasser 100 caractères';
  }
  return '';
}

getEmailError(): string {
  if (this.f['email'].hasError('required')) {
    return 'L\'email est requis';
  }
  if (this.f['email'].hasError('email')) {
    return 'Veuillez entrer une adresse email valide';
  }
  return '';
}

getPhoneNumberError(): string {
  if (this.f['phoneNumber'].hasError('pattern')) {
    return 'Le numéro de téléphone doit contenir entre 8 et 15 chiffres';
  }
  return '';
}

getPasswordError(): string {
  if (this.f['password'].hasError('required')) {
    return 'Le mot de passe est requis';
  }
  if (this.f['password'].hasError('minlength')) {
    return 'Le mot de passe doit contenir au moins 8 caractères';
  }
  if (this.f['password'].hasError('pattern')) {
    return 'Le mot de passe doit contenir au moins une majuscule, une minuscule et un chiffre';
  }
  return '';
}


getConfirmPasswordError(): string {
  if (this.f['confirmPassword'].hasError('required')) {
    return 'La confirmation du mot de passe est requise';
  }
  if (this.passwordMismatchError) {
    return 'Les mots de passe ne correspondent pas';
  }
  return '';
}

getCountryError(): string {
  if (this.f['countryId'].hasError('required')) {
    return 'Veuillez sélectionner votre pays';
  }
  return '';
}

  get phoneCodeMismatch(): boolean {
  return (this.registerForm.errors?.['phoneCodeMismatch'] ?? false) &&
         (this.registerForm.get('phoneCode')?.touched || 
          this.registerForm.get('countryId')?.touched ||
          this.registerForm.get('phoneCode')?.dirty ||
          this.registerForm.get('countryId')?.dirty);
}

  // Validator personnalisé pour vérifier que l'indicatif correspond au pays
 phoneCodeValidator = (control: AbstractControl): { phoneCodeMismatch: boolean } | null => {
  const form = control as FormGroup; // cast en FormGroup
  const countryId = form.get('countryId')?.value;
  const phoneCode = form.get('phoneCode')?.value;

  if (!countryId || !phoneCode) return null;

  const selectedCountry = this.countries.find(c => c.id == countryId);
  if (!selectedCountry) return null;

  return phoneCode === selectedCountry.phoneCode ? null : { phoneCodeMismatch: true };
};

  onSubmit() {
    console.log('Form submitted');
    if (this.registerForm.invalid) {
      console.log('Form invalid', this.registerForm.value); 
      this.registerForm.markAllAsTouched();
      return;
    }

    // Créer le payload
  const formValue = this.registerForm.value;

  const dto: any = {
    ...formValue,
    phone: formValue.phoneCode + formValue.phoneNumber, // concaténation
    countryId: Number(formValue.countryId) // <-- conversion en entier
  };

  // supprimer les champs inutiles
  delete dto.phoneCode;
  delete dto.phoneNumber; 

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.authService.register(dto).subscribe({
      next: res => {
        console.log('Inscription réussie', res);
        this.isLoading.set(false);
        // ✅ SweetAlert success avec redirection auto
      Swal.fire({
        icon: 'success',
        title: 'Inscription réussie 🎉',
        text: 'Un code de vérification vous a été envoyé.',
        timer: 3000, // durée en ms (2,5s)
        timerProgressBar: true,
        showConfirmButton: false, // pas besoin de bouton
        didClose: () => {
         /*// Redirection vers la page de connexion
        this.router.navigate(['/login']); */
           //  Envoi du numéro à la page OTP
        this.router.navigate(['/otp'], { queryParams: { phone: dto.phone } });
         }
       });
      },
      error: err => {
        console.error(err);
        this.errorMessage.set(err?.error?.message || 'Une erreur est survenue');
        this.isLoading.set(false);
        // ❌ SweetAlert erreur
      Swal.fire({
        icon: 'error',
        title: 'Échec de l’inscription',
        text: err.error?.message || 'Une erreur est survenue. Veuillez réessayer.',
        confirmButtonColor: '#f97316'
      });
      }
    });
  }

}