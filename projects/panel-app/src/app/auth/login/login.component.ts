// ================================================================
// LOGIN COMPONENT - AVEC VALIDATION ET MESSAGES D'ERREUR AMÉLIORÉS
// ================================================================

import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

// Material Imports
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatRippleModule } from '@angular/material/core';
import { AuthService } from '@services/auth/auth.service';
import { interval, Subscription } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'panel-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatProgressBarModule,
    MatSnackBarModule,
    MatRippleModule
  ],
  template: `
<div class="login-background"> 
  <div class="bg-shape bg-shape-top-left"></div> 
  <div class="bg-shape bg-shape-bottom-right"></div>
  
  <div class="login-wrapper"> 
    <div class="login-card" [class.shake]="shouldShake()"> 
      <div class="logo-container"> 
        <img src="/images/logo_panel_orange.png" alt="Panel Logo" class="app-logo"> 
      </div> 
      
      <h1 class="login-title">Connexion</h1> 
      
      <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="login-form"> 
        
        <!-- ============================================ -->
        <!-- CHAMP EMAIL/TÉLÉPHONE avec messages d'erreur -->
        <!-- ============================================ -->
        <div class="input-group"> 
          <div class="input-icon"> 
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"> 
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
              <polyline points="22,6 12,13 2,6"></polyline> 
            </svg> 
          </div> 
          
          <input 
            type="text" 
            formControlName="login"
            placeholder="Email ou Numéro de téléphone" 
            autocomplete="username"
            (blur)="onLoginFieldBlur()"
            [class.error]="showLoginError()" 
          > 
          
          <!-- Message d'erreur pour le champ login -->
          <div class="field-error" *ngIf="showLoginError()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <span>{{ getLoginErrorMessage() }}</span>
          </div>
        </div> 
        
        <!-- ============================================ -->
        <!-- CHAMP MOT DE PASSE avec messages d'erreur -->
        <!-- ============================================ -->
        <div class="input-group"> 
          <div class="input-icon"> 
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"> 
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect> 
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path> 
            </svg> 
          </div> 
          
          <input 
            [type]="hidePassword() ? 'password' : 'text'" 
            formControlName="password" 
            placeholder="Mot de passe" 
            autocomplete="current-password"
            (blur)="onPasswordFieldBlur()"
            [class.error]="showPasswordError()" 
          > 
          
          <button type="button" class="toggle-password" (click)="togglePasswordVisibility()" 
            aria-label="Toggle password visibility">
            <svg *ngIf="hidePassword()" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"> 
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
              <circle cx="12" cy="12" r="3"></circle> 
            </svg> 
            <svg *ngIf="!hidePassword()" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path> 
              <line x1="1" y1="1" x2="23" y2="23"></line> 
            </svg> 
          </button>
          
          <!-- Message d'erreur pour le mot de passe -->
          <div class="field-error" *ngIf="showPasswordError()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <span>{{ getPasswordErrorMessage() }}</span>
          </div>
        </div> 
        
        <!-- Options (Remember me + Forgot password) -->
        <div class="form-options"> 
          <label class="checkbox-container"> 
            <input type="checkbox" formControlName="rememberMe"> 
            <span class="checkmark"></span> 
            <span class="label-text">Se souvenir de moi</span> 
          </label> 
          <a routerLink="/forgot-password" class="forgot-link">Mot de passe oublié?</a> 
        </div> 
        
        <!-- Message de blocage temporaire -->
        <div class="warning-message" *ngIf="isBlocked()">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <div>
            <strong>Trop de tentatives échouées</strong>
            <p>Veuillez réessayer dans {{ remainingTime() }}</p>
          </div>
        </div>
        <!-- Message d'erreur global (erreurs serveur) avec bouton de fermeture -->
        <div class="error-message" *ngIf="!!errorMessage()"> 
          <div class="error-content">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <span>{{ errorMessage() }}</span>
          </div>
          <button type="button" class="close-error" (click)="closeErrorMessage()" aria-label="Fermer le message d'erreur">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div> 
        
        <!-- Bouton de connexion --> 
        <button type="submit" class="btn-login" [disabled]="isLoading()" > 
          <span> 
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"> 
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path> 
              <polyline points="10 17 15 12 10 7"></polyline> 
              <line x1="15" y1="12" x2="3" y2="12"></line> 
            </svg> 
            {{ isLoading() ? 'Connection...' : ' SE CONNECTER' }}
          </span> 
        </button> 
        
        <!-- Divider --> 
        <div class="divider"> 
          <span>Ou se connecter avec</span> 
        </div> 
        
        <!-- Boutons de connexion sociale --> 
        <div class="social-login"> 
          <button type="button" class="btn-social btn-google" (click)="loginWithGoogle()"> 
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"> 
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/> 
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/> 
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/> 
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/> 
            </svg> 
            <span>Google</span> 
          </button> 
          
          <button type="button" class="btn-social btn-facebook" (click)="loginWithFacebook()"> 
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"> 
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/> 
            </svg> 
            <span>Facebook</span> 
          </button>
        </div> 
        
        <!-- Lien vers inscription --> 
        <p class="register-text"> 
          Pas encore de compte ? 
          <a routerLink="/register">Inscrivez-vous</a> 
        </p> 
      </form> 
    </div> 
  </div> 
</div>
  `,
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  private snackBar = inject(MatSnackBar);

  // Signals
  isLoading = signal(false);
  hidePassword = signal(true);
  errorMessage = signal<string>('');
  shouldShake = signal(false);
  isBlocked = signal(false);
  remainingTime = signal('');

// Gestion des tentatives
  private maxAttempts = 5; // Nombre max de tentatives
  private blockDuration = 5 * 60 * 1000; // 5 minutes en millisecondes
  private attemptCount = 0;
  private blockEndTime: number | null = null;
  private timerSubscription?: Subscription;

  // Form
  loginForm: FormGroup;

  constructor() {
    this.loginForm = this.fb.group({
      login: ['', [Validators.required, this.validateLoginField.bind(this)]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)]],
      rememberMe: [false]
    });
  }

  ngOnInit(): void {
    if (this.authService.isAuthenticated) {
      this.router.navigate(['/dashboard']);
    }
    this.loadSavedCredentials();
    this.checkBlockStatus();
  }
  ngOnDestroy(): void {
    this.timerSubscription?.unsubscribe();
  }

// ================================================================
  // GESTION DU BLOCAGE APRÈS TENTATIVES MULTIPLES
  // ================================================================
  private checkBlockStatus(): void {
    const blockData = localStorage.getItem('panel_login_block');
    
    if (blockData) {
      const { endTime, attempts } = JSON.parse(blockData);
      const now = Date.now();
      
      if (now < endTime) {
        this.attemptCount = attempts;
        this.blockEndTime = endTime;
        this.isBlocked.set(true);
        this.startBlockTimer();
      } else {
        this.resetAttempts();
      }
    }
  }

  private startBlockTimer(): void {
    this.timerSubscription = interval(1000).subscribe(() => {
      if (this.blockEndTime) {
        const remaining = this.blockEndTime - Date.now();
        
        if (remaining <= 0) {
          this.resetAttempts();
          this.timerSubscription?.unsubscribe();
        } else {
          this.remainingTime.set(this.formatTime(remaining));
        }
      }
    });
  }

  private formatTime(ms: number): string {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  private incrementAttempts(): void {
    this.attemptCount++;
    
    if (this.attemptCount >= this.maxAttempts) {
      this.blockEndTime = Date.now() + this.blockDuration;
      this.isBlocked.set(true);
      
      localStorage.setItem('panel_login_block', JSON.stringify({
        endTime: this.blockEndTime,
        attempts: this.attemptCount
      }));
      
      this.startBlockTimer();
      
      this.errorMessage.set('');
    }
  }

  private resetAttempts(): void {
    this.attemptCount = 0;
    this.blockEndTime = null;
    this.isBlocked.set(false);
    this.remainingTime.set('');
    localStorage.removeItem('panel_login_block');
  }

  // ================================================================
// CONFIGURATION DES PAYS SUPPORTÉS
// ================================================================
private readonly SUPPORTED_COUNTRIES = {
  senegal: {
    code: '221',
    pattern: /^[67]\d{8}$/,  // 77... ou 70... (9 chiffres)
    example: '771234567'
  },
  mali: {
    code: '223',
    pattern: /^[567]\d{7}$/,  // 5X, 6X, 7X (8 chiffres)
    example: '70123456'
  },
  togo: {
    code: '228',
    pattern: /^[79]\d{7}$/,  // 7X ou 9X (8 chiffres)
    example: '90123456'
  },
  burkinaFaso: {
    code: '226',
    pattern: /^[567]\d{7}$/,  // 5X, 6X, 7X (8 chiffres)
    example: '70123456'
  },
  coteDivoire: {
    code: '225',
    pattern: /^[0157]\d{9}$/,  // 0X, 1X, 5X, 7X (10 chiffres)
    example: '0701234567'
  },
  benin: {
    code: '229',
    pattern: /^[569]\d{7}$/,  // 5X, 6X, 9X (8 chiffres)
    example: '90123456'
  }
};


  // ================================================================
  // VALIDATION PERSONNALISÉE DU CHAMP LOGIN
  // ================================================================
  private validateLoginField(control: AbstractControl): ValidationErrors | null {
    const value = control.value?.trim();
    
    if (!value) {
      return null; // Le validateur 'required' gère ce cas
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    // Patterns téléphone - Support plusieurs formats
  /*const phonePatterns = {
    // Format local Sénégal : 771234567 ou 701234567
    local: /^[67]\d{8}$/,
    // Format avec indicatif : +221771234567
    withPlus: /^\+221[67]\d{8}$/,
    // Format avec indicatif sans + : 221771234567
    withoutPlus: /^221[67]\d{8}$/,
    // Format avec espaces : +221 77 123 45 67 ou 77 123 45 67
    withSpaces: /^(\+221\s?)?[67]\d(\s?\d{3}){2}\s?\d{2}$/
  };*/

    // Déterminer le type de saisie
  const containsAt = value.includes('@');
  const cleanValue = value.replace(/\s/g, ''); // Enlever les espaces pour la validation

    if (containsAt) {
      // L'utilisateur semble vouloir saisir un email
      if (!emailPattern.test(value)) {
        return { invalidEmail: true };
      }
    }  else {
    // Validation téléphone multi-pays
    const isValidPhone = this.validatePhoneNumber(cleanValue);

    if (!isValidPhone) {
      const isNumeric = /^[\d\s\+]+$/.test(value);
      if (isNumeric) {
        return { invalidPhone: true };
      } else {
        return { invalidFormat: true };
      }
    }
  }

    return null;
  }

  // ================================================================
// VALIDATION D'UN NUMÉRO DE TÉLÉPHONE (tous pays supportés)
// ================================================================
private validatePhoneNumber(phoneNumber: string): boolean {
  // Enlever les espaces et le + pour la validation
  const cleanPhone = phoneNumber.replace(/[\s\+]/g, '');

  // Pour chaque pays supporté
  for (const country of Object.values(this.SUPPORTED_COUNTRIES)) {
    // Format avec indicatif complet : +221771234567 ou 221771234567
    const withCodePattern = new RegExp(`^${country.code}${country.pattern.source.slice(1)}`);
    if (withCodePattern.test(cleanPhone)) {
      return true;
    }

    // Format local (sans indicatif) : 771234567
    if (country.pattern.test(cleanPhone)) {
      return true;
    }
  }

  return false;
}

// ================================================================
// DÉTECTION DU PAYS À PARTIR DU NUMÉRO
// ================================================================
private detectCountryFromPhone(phoneNumber: string): { code: string; pattern: RegExp } | null {
  const cleanPhone = phoneNumber.replace(/[\s\+]/g, '');

  // Vérifier d'abord si le numéro commence par un indicatif connu
  for (const country of Object.values(this.SUPPORTED_COUNTRIES)) {
    if (cleanPhone.startsWith(country.code)) {
      return country;
    }
  }

  // Sinon, essayer de détecter par le pattern local
  for (const country of Object.values(this.SUPPORTED_COUNTRIES)) {
    if (country.pattern.test(cleanPhone)) {
      return country;
    }
  }

  return null;
}

// ================================================================
// NORMALISATION DU TÉLÉPHONE AVANT ENVOI (Multi-pays)
// ================================================================
private normalizePhoneNumber(phoneNumber: string): string {
  let cleanPhone = phoneNumber.replace(/\s/g, ''); // Enlever espaces

  // Si déjà au format international complet (+XXX...)
  if (cleanPhone.startsWith('+')) {
    return cleanPhone;
  }

  // Détecter le pays
  const detectedCountry = this.detectCountryFromPhone(cleanPhone);

  if (detectedCountry) {
    // Si le numéro commence déjà par l'indicatif (sans +)
    if (cleanPhone.startsWith(detectedCountry.code)) {
      return '+' + cleanPhone;
    }
    
    // Si c'est un format local, ajouter l'indicatif
    if (detectedCountry.pattern.test(cleanPhone)) {
      return '+' + detectedCountry.code + cleanPhone;
    }
  }

  // Si on ne peut pas détecter le pays, on tente avec le Sénégal par défaut
  // (car c'est probablement le pays principal de votre application)
  const senegalPattern = this.SUPPORTED_COUNTRIES.senegal.pattern;
  if (senegalPattern.test(cleanPhone)) {
    return '+' + this.SUPPORTED_COUNTRIES.senegal.code + cleanPhone;
  }

  // Si rien ne marche, retourner tel quel
  return cleanPhone.startsWith('+') ? cleanPhone : '+' + cleanPhone;
}
  // ================================================================
  // GESTION DE LA VISIBILITÉ DU MOT DE PASSE
  // ================================================================
  togglePasswordVisibility(): void {
    this.hidePassword.set(!this.hidePassword());
  }

   // ================================================================
  // FERMETURE DU MESSAGE D'ERREUR GLOBAL
  // ================================================================
  closeErrorMessage(): void {
    this.errorMessage.set('');
  }

  // ================================================================
  // DÉTECTION DES ERREURS À AFFICHER
  // ================================================================
  showLoginError(): boolean {
    const control = this.loginForm.get('login');
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  showPasswordError(): boolean {
    const control = this.loginForm.get('password');
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  // ================================================================
  // MESSAGES D'ERREUR CONTEXTUELS
  // ================================================================
  getLoginErrorMessage(): string {
    const control = this.loginForm.get('login');
    
    if (!control || !control.errors) {
      return '';
    }

    if (control.errors['required']) {
      return 'Veuillez saisir votre email ou numéro de téléphone';
    }

    if (control.errors['invalidEmail']) {
      return 'Format d\'email invalide. Exemple : user@example.com';
    }

    if (control.errors['invalidPhone']) {
      return 'Format de téléphone invalide. Exemple : 771234567, +221771234567 ou 77 123 45 67';
    }

    if (control.errors['invalidFormat']) {
      return 'Veuillez entrer un email valide ou un numéro de téléphone';
    }

    return 'Saisie invalide';
  }

  getPasswordErrorMessage(): string {
    const control = this.loginForm.get('password');
    
    if (!control || !control.errors) {
      return '';
    }

    if (control.errors['required']) {
      return 'Veuillez saisir votre mot de passe';
    }

   /* if (control.errors['minlength']) {
      const minLength = control.errors['minlength'].requiredLength;
      const actualLength = control.errors['minlength'].actualLength;
      return `Le mot de passe doit contenir au moins ${minLength} caractères (actuellement ${actualLength})`;
    }
     if (control.errors['pattern']) {
    return 'Le mot de passe doit contenir au moins une lettre majuscule, une lettre minuscule et un chiffre';
  }*/

    return 'Mot de passe invalide';
  }

  // ================================================================
  // GESTION DES ÉVÉNEMENTS BLUR (perte de focus)
  // ================================================================
  onLoginFieldBlur(): void {
    this.loginForm.get('login')?.markAsTouched();
  }

  onPasswordFieldBlur(): void {
    this.loginForm.get('password')?.markAsTouched();
  }

  // ================================================================
  // SOUMISSION DU FORMULAIRE
  // ================================================================
  onSubmit(): void {
    if (this.isBlocked()) {
      return;
    }
    // Marquer tous les champs comme touchés pour afficher les erreurs
    if (this.loginForm.invalid) {
      this.markFormGroupTouched(this.loginForm);
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    const credentials = this.loginForm.value;

    // ✅ NORMALISATION : Nettoyer et formater le login avant envoi
  let normalizedLogin = credentials.login.trim();
  
   // Si ce n'est pas un email, normaliser le téléphone
  if (!normalizedLogin.includes('@')) {
    normalizedLogin = this.normalizePhoneNumber(normalizedLogin);
    console.log('📞 Numéro normalisé envoyé au backend :', normalizedLogin);
  }

    this.authService.login({
      login: credentials.login.trim(),
      password: credentials.password
    }).subscribe({
      next: (response) => {
        this.resetAttempts();
        if (credentials.rememberMe) {
          this.saveCredentials(credentials.login);
        } else {
          this.clearSavedCredentials();
        }

        this.snackBar.open(
          `Bienvenue ${response.user.firstname} !`,
          'Fermer',
          {
            duration: 3000,
            panelClass: 'success-snackbar',
            horizontalPosition: 'center',
            verticalPosition: 'top'
          }
        );

        setTimeout(() => {
          this.router.navigate(['/dashboard']);
        }, 500);
      },
      error: (err: HttpErrorResponse) => {
        console.error("❌ ERREUR COMPLÈTE :", err);
        console.error("📌 STATUS:", err.status);
        console.error("📌 MESSAGE:", err.error);

        // Messages d'erreur contextuels basés sur le code HTTP
        if (err.status === 401) {
           // On gère ici à la fois indentifiants incorrectes et Utilisateur inexistant
          this.errorMessage.set('Identifiants incorrects. Vérifiez votre email/téléphone et mot de passe.');
        } else if (err.status === 403) {
          // Compte inactif/banni
          const message = err.error?.message || '';
          
            if (message.includes('inactive') || err.error?.status === 'inactive') {
               this.errorMessage.set('Votre compte n\'est pas actif. Veuillez vérifier votre email pour l\'activer.');
            } else if (message.includes('banned') || err.error?.status === 'banned') { 
              this.errorMessage.set('Votre compte a été suspendu. Contactez le support pour plus d\'informations.');
            } else {
            this.errorMessage.set('Accès refusé. Contactez le support si le problème persiste.');
            } 
        } else if (err.status === 0) {
          this.errorMessage.set('Impossible de se connecter au serveur. Vérifiez votre connexion internet.');
        } else {
          this.errorMessage.set('Une erreur est survenue. Veuillez réessayer.');
        }

        this.isLoading.set(false);
        this.incrementAttempts();

        // Animation de secousse
        this.shouldShake.set(true);
        setTimeout(() => this.shouldShake.set(false), 500);
      }
    });
  }

  // ================================================================
  // MÉTHODES AUXILIAIRES
  // ================================================================
  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();

      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  // ================================================================
  // GESTION DU "SE SOUVENIR DE MOI"
  // ================================================================
  private loadSavedCredentials(): void {
    const savedLogin = localStorage.getItem('panel_saved_login');
    if (savedLogin) {
      this.loginForm.patchValue({
        login: savedLogin,
        rememberMe: true
      });
    }
  }

  private saveCredentials(login: string): void {
    localStorage.setItem('panel_saved_login', login);
  }

  private clearSavedCredentials(): void {
    localStorage.removeItem('panel_saved_login');
  }

  // ================================================================
  // CONNEXION SOCIALE (Placeholders)
  // ================================================================
  loginWithGoogle(): void {
    if (this.isBlocked()) return;

    this.snackBar.open(
      'Connexion Google en cours de développement...',
      'Fermer',
      {
        duration: 2000,
        horizontalPosition: 'center',
        verticalPosition: 'top'
      }
    );
  }

  loginWithFacebook(): void {
    if (this.isBlocked()) return;
    this.snackBar.open(
      'Connexion Facebook en cours de développement...',
      'Fermer',
      {
        duration: 2000,
        horizontalPosition: 'center',
        verticalPosition: 'top'
      }
    );
  }
}