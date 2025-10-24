import { CommonModule } from "@angular/common";
import { Component, OnInit, signal } from "@angular/core";
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from "@angular/forms";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatOptionModule } from "@angular/material/core";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { Router } from "@angular/router";
import { ReferenceDataService } from "shared-services/lib/reference-data/reference-data.service";
import { AuthService } from "shared-services/lib/auth/auth.service";
import Swal from 'sweetalert2';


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

  <!-- Slogan -->
  <p class="slogan">Participez, donnez votre avis et influencez l’avenir ✨</p>

  <!-- Carte d'inscription -->
  <div class="register-card animate">
    <h2 class="title">Créer un compte</h2>
    <p class="subtitle">Rejoignez notre communauté de participants et soyez récompensé 🎁</p>

    <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" novalidate>

      <div class="form-row">
        <div class="form-group">
          <label>Prénom</label>
          <input type="text" formControlName="firstname" />
        </div>
        <div class="form-group">
          <label>Nom</label>
          <input type="text" formControlName="lastname" />
        </div>
      </div>

      <div class="form-group">
        <label>Email</label>
        <input type="email" formControlName="email" />
      </div>

      <!-- Champ téléphone combiné -->
      <div class="form-group phone-combined">
        <label>Téléphone</label>
        <div class="phone-input-wrapper">
          <div class="phone-code-wrapper">
            <select formControlName="phoneCode" >
              <option *ngFor="let c of countries" [value]="c.phoneCode">
                {{ c.flag }} {{ c.phoneCode }}
              </option>
            </select>
            <span class="arrow">&#9662;</span> <!-- flèche vers le bas -->
          </div>
          <input type="text" formControlName="phoneNumber" placeholder="Entrez votre numéro" />
        </div>
      </div>

      <div class="form-group password-group">
        <label for="password">Mot de passe</label>
        <div class="input-wrapper">
          <input id="password" [type]="showPassword ? 'text' : 'password'"
            formControlName="password" placeholder="Entrez votre mot de passe"/>
          <span class="toggle-password" (click)="showPassword = !showPassword">
            <i class="fa" [ngClass]="showPassword ? 'fa-eye-slash' : 'fa-eye'"></i>
          </span>
        </div>
      </div>

      <div class="form-group password-group">
        <label for="confirmPassword">Confirmation mot de passe</label>
        <div class="input-wrapper">
          <input id="confirmPassword" [type]="showConfirmPassword ? 'text' : 'password'"
               formControlName="confirmPassword" placeholder="Confirmez votre mot de passe"/>
          <span class="toggle-password" (click)="showConfirmPassword = !showConfirmPassword">
            <i class="fa" [ngClass]="showConfirmPassword ? 'fa-eye-slash' : 'fa-eye'"></i>
          </span>
        </div>
     </div>


      <div class="form-group country-select">
        <label>Pays</label>
        <div class="select-wrapper">
          <select formControlName="countryId">
            <option value="" disabled hidden>Sélectionner votre pays</option>
            <option *ngFor="let c of countries" [value]="c.id">
               {{ c.flag }} {{ c.name }}
            </option>
          </select>
          <span class="arrow">&#9662;</span>
        </div>
       </div>

      <div class="form-group">
        <label>Code parrainage</label>
        <input type="text" formControlName="referralCode" />
      </div>

      <div class="form-check">
        <input type="checkbox" formControlName="acceptTerms" id="acceptTerms" />
        <label for="acceptTerms">J’accepte les conditions d’utilisation</label>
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


  genders = ['male', 'female', 'other'];

  constructor(private fb: FormBuilder, private authService: AuthService, private referencedataService: ReferenceDataService, private router: Router) {}

  
  ngOnInit(): void {
    this.loadCountries();

    this.registerForm = this.fb.group({
      firstname: ['', [Validators.required, Validators.maxLength(100)]],
      lastname: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      phoneCode: ['+221', Validators.required],  // indicatif par défaut
      phoneNumber: ['', [Validators.pattern(/^\+?[1-9]\d{7,14}$/)]], 
      password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)]],
      confirmPassword: ['', Validators.required],
      countryId: ['', Validators.required],
      referralCode: ['', Validators.maxLength(20)],
      acceptTerms: [false, Validators.requiredTrue]
    }, { validators: this.passwordsMatch });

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