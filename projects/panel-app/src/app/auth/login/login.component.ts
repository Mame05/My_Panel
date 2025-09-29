// ================================================================
// LOGIN COMPONENT - PANEL APP (MOBILE-FIRST)
// ================================================================
// Fichier: projects/panel-app/src/app/auth/login/login.component.ts

import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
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
import {AuthService} from '@services/auth/auth.service';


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
    <div class="login-page">
      <!-- Progress Bar -->
      <mat-progress-bar
        *ngIf="isLoading()"
        mode="indeterminate"
        color="primary"
        class="progress-bar-top">
      </mat-progress-bar>

      <!-- Background Pattern -->
      <div class="background-pattern">
        <div class="circle circle-1"></div>
        <div class="circle circle-2"></div>
        <div class="circle circle-3"></div>
      </div>

      <!-- Login Container -->
      <div class="login-container">

        <!-- Logo & Header -->
        <div class="login-header">
          <div class="logo-wrapper">
            <div class="logo-icon">
              <span class="logo-text">AS</span>
            </div>
            <div class="logo-glow"></div>
          </div>

          <h1 class="app-title">Afrik Survey</h1>
          <p class="app-subtitle">Gagnez en partageant vos opinions</p>
        </div>

        <!-- Login Form Card -->
        <div class="login-card">
          <div class="welcome-section">
            <h2 class="welcome-title">Bon retour ! 👋</h2>
            <p class="welcome-subtitle">
              Connectez-vous pour découvrir les nouveaux sondages
            </p>
          </div>

          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="login-form">

            <!-- Email/Phone Field -->
            <div class="form-field">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Email ou Téléphone</mat-label>
                <mat-icon matPrefix class="field-icon">person</mat-icon>
                <input
                  matInput
                  formControlName="login"
                  placeholder="exemple@email.com ou 77XXXXXXX"
                  [class.error-input]="loginForm.get('login')?.invalid && loginForm.get('login')?.touched"
                  autocomplete="username">
                <mat-error *ngIf="loginForm.get('login')?.hasError('required')">
                  Ce champ est requis
                </mat-error>
                <mat-error *ngIf="loginForm.get('login')?.hasError('pattern')">
                  Format invalide
                </mat-error>
              </mat-form-field>
            </div>

            <!-- Password Field -->
            <div class="form-field">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Mot de passe</mat-label>
                <mat-icon matPrefix class="field-icon">lock</mat-icon>
                <input
                  matInput
                  [type]="hidePassword() ? 'password' : 'text'"
                  formControlName="password"
                  placeholder="••••••••"
                  autocomplete="current-password">
                <button
                  mat-icon-button
                  matSuffix
                  (click)="hidePassword.set(!hidePassword())"
                  type="button"
                  class="toggle-password">
                  <mat-icon>{{ hidePassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
                </button>
                <mat-error *ngIf="loginForm.get('password')?.hasError('required')">
                  Le mot de passe est requis
                </mat-error>
                <mat-error *ngIf="loginForm.get('password')?.hasError('minlength')">
                  Minimum 6 caractères
                </mat-error>
              </mat-form-field>
            </div>

            <!-- Remember & Forgot -->
            <div class="form-options">
              <mat-checkbox formControlName="rememberMe" color="primary">
                Se souvenir de moi
              </mat-checkbox>
              <a routerLink="/auth/forgot-password" class="forgot-link">
                Mot de passe oublié ?
              </a>
            </div>

            <!-- Error Message -->
            <div *ngIf="errorMessage()" class="error-message">
              <mat-icon>error</mat-icon>
              <span>{{ errorMessage() }}</span>
            </div>

            <!-- Submit Button -->
            <button
              mat-raised-button
              color="primary"
              type="submit"
              [disabled]="loginForm.invalid || isLoading()"
              class="submit-button"
              matRipple>
              <span *ngIf="!isLoading()">Se connecter</span>
              <span *ngIf="isLoading()">Connexion...</span>
            </button>

            <!-- Social Login (Optional) -->
            <div class="divider">
              <span>OU</span>
            </div>

            <div class="social-login">
              <button
                mat-stroked-button
                type="button"
                class="social-button google"
                matRipple>
                <img src="assets/icons/google.svg" alt="Google" class="social-icon">
                <span>Continuer avec Google</span>
              </button>

              <button
                mat-stroked-button
                type="button"
                class="social-button facebook"
                matRipple>
                <img src="assets/icons/facebook.svg" alt="Facebook" class="social-icon">
                <span>Continuer avec Facebook</span>
              </button>
            </div>

            <!-- Register Link -->
            <div class="register-section">
              <p>Pas encore de compte ?</p>
              <a routerLink="/auth/register" class="register-link">
                Inscrivez-vous et gagnez <strong>100 points</strong> ! 🎁
              </a>
            </div>
          </form>
        </div>

        <!-- Features Banner -->
        <div class="features-banner">
          <div class="feature-item">
            <mat-icon>paid</mat-icon>
            <span>Gagnez de l'argent</span>
          </div>
          <div class="feature-item">
            <mat-icon>schedule</mat-icon>
            <span>5-10 min/sondage</span>
          </div>
          <div class="feature-item">
            <mat-icon>security</mat-icon>
            <span>100% sécurisé</span>
          </div>
        </div>

      </div>
    </div>
  `,
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  private snackBar = inject(MatSnackBar);

  // Signals
  isLoading = signal(false);
  hidePassword = signal(true);
  errorMessage = signal('');

  // Form
  loginForm: FormGroup;

  constructor() {
    this.loginForm = this.fb.group({
      login: ['', [Validators.required, this.validateLoginField]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      rememberMe: [false]
    });
  }

  ngOnInit(): void {
    // Check if already authenticated
    if (this.authService.isAuthenticated) {
      this.router.navigate(['/dashboard']);
    }

    // Load saved credentials if "remember me" was checked
    this.loadSavedCredentials();
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.markFormGroupTouched(this.loginForm);
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    const credentials = this.loginForm.value;

    this.authService.login({
      login: credentials.login,
      password: credentials.password
    }).subscribe({
      next: (response) => {
        // Save credentials if remember me is checked
        if (credentials.rememberMe) {
          this.saveCredentials(credentials.login);
        } else {
          this.clearSavedCredentials();
        }

        // Show success message
        this.snackBar.open(
          `Bienvenue ${response.user.firstname} ! 🎉`,
          'Fermer',
          {
            duration: 3000,
            panelClass: 'success-snackbar',
            horizontalPosition: 'center',
            verticalPosition: 'top'
          }
        );

        // Navigate to dashboard
        setTimeout(() => {
          this.router.navigate(['/dashboard']);
        }, 500);
      },
      error: (error) => {
        this.isLoading.set(false);

        if (error.status === 401) {
          this.errorMessage.set('Email/téléphone ou mot de passe incorrect');
        } else if (error.status === 429) {
          this.errorMessage.set('Trop de tentatives. Réessayez plus tard.');
        } else {
          this.errorMessage.set('Erreur de connexion. Veuillez réessayer.');
        }

        // Shake animation on error
        const card = document.querySelector('.login-card');
        card?.classList.add('shake');
        setTimeout(() => card?.classList.remove('shake'), 500);
      }
    });
  }

  // Custom validator for email or phone
  private validateLoginField(control: any): {[key: string]: boolean} | null {
    const value = control.value;
    if (!value) return null;

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phonePattern = /^[67]\d{7}$/; // Sénégal phone pattern

    if (emailPattern.test(value) || phonePattern.test(value)) {
      return null;
    }
    return { pattern: true };
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }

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
}
