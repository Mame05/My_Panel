// projects/admin-app/src/app/auth/login/admin-login.component.ts
import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

// Material
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDividerModule } from '@angular/material/divider';

// Services
import { AuthService } from '../../../../../shared-services/src/lib/auth/auth.service';
import { LoadingService } from '../../../../../shared-services/src/lib/loading/loading.service';
import { map, switchMap } from 'rxjs/operators';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatCheckboxModule,
    MatDividerModule
  ],
  template: `
    <div class="admin-login-wrapper">

      <!-- Background avec motifs africains -->
      <div class="background-layer">
        <div class="gradient-primary"></div>
        <div class="pattern-african"></div>
        <div class="floating-shapes">
          <div class="shape shape-1"></div>
          <div class="shape shape-2"></div>
          <div class="shape shape-3"></div>
        </div>
      </div>

      <!-- Container principal -->
      <div class="login-container">

        <!-- Section gauche - Branding -->
        <div class="branding-section">
          <div class="branding-content">

            <!-- Logo et titre -->
            <div class="brand-header">
              <div class="logo-circle">
                <mat-icon class="logo-icon">analytics</mat-icon>
              </div>
              <div class="brand-text">
                <h1 class="brand-title">Afrik Survey</h1>
                <p class="brand-subtitle">Administration Portal</p>
              </div>
            </div>

            <!-- Features list -->
            <div class="features-list">
              <div class="feature-item">
                <div class="feature-icon">
                  <mat-icon>dashboard</mat-icon>
                </div>
                <div class="feature-text">
                  <h3>Tableau de bord complet</h3>
                  <p>Gérez vos sondages et panélistes en temps réel</p>
                </div>
              </div>

              <div class="feature-item">
                <div class="feature-icon">
                  <mat-icon>security</mat-icon>
                </div>
                <div class="feature-text">
                  <h3>Sécurité avancée</h3>
                  <p>Authentification multi-facteurs et chiffrement</p>
                </div>
              </div>

              <div class="feature-item">
                <div class="feature-icon">
                  <mat-icon>insights</mat-icon>
                </div>
                <div class="feature-text">
                  <h3>Analyses détaillées</h3>
                  <p>Rapports et statistiques en temps réel</p>
                </div>
              </div>
            </div>

            <!-- Stats -->
            <div class="stats-grid">
              <div class="stat-card">
                <div class="stat-value">250K+</div>
                <div class="stat-label">Panélistes</div>
              </div>
              <div class="stat-card">
                <div class="stat-value">15K+</div>
                <div class="stat-label">Sondages</div>
              </div>
              <div class="stat-card">
                <div class="stat-value">98%</div>
                <div class="stat-label">Satisfaction</div>
              </div>
            </div>

          </div>
        </div>

        <!-- Section droite - Formulaire -->
        <div class="form-section">
          <div class="form-container">

            <!-- Card glassmorphism -->
            <div class="glass-card" [class.loading]="isLoading">

              <!-- Header -->
              <div class="card-header">
                <div class="header-icon">
                  <mat-icon>admin_panel_settings</mat-icon>
                </div>
                <h2 class="header-title">Connexion Administrateur</h2>
                <p class="header-description">
                  Accédez au back-office de gestion
                </p>
              </div>

              <!-- Alert sécurité -->
              <div class="security-alert">
                <mat-icon class="alert-icon">verified_user</mat-icon>
                <div class="alert-content">
                  <strong>Accès Sécurisé</strong>
                  <span>Réservé aux administrateurs autorisés uniquement</span>
                </div>
              </div>

              <!-- Formulaire -->
              <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="login-form">

                <!-- Email -->
                <div class="form-group">
                  <label class="form-label">
                    <mat-icon>email</mat-icon>
                    Email Administrateur
                  </label>
                  <mat-form-field appearance="outline" class="modern-field">
                    <input matInput
                           type="email"
                           formControlName="login"
                           placeholder="admin@afriksurvey.com"
                           autocomplete="username"
                           [readonly]="isLoading">
                    <mat-icon matSuffix class="suffix-icon">account_circle</mat-icon>
                    <mat-error *ngIf="loginForm.get('login')?.hasError('required')">
                      Email requis
                    </mat-error>
                    <mat-error *ngIf="loginForm.get('login')?.hasError('email')">
                      Format email invalide
                    </mat-error>
                  </mat-form-field>
                </div>

                <!-- Password -->
                <div class="form-group">
                  <label class="form-label">
                    <mat-icon>lock</mat-icon>
                    Mot de passe
                  </label>
                  <mat-form-field appearance="outline" class="modern-field">
                    <input matInput
                           [type]="hidePassword ? 'password' : 'text'"
                           formControlName="password"
                           placeholder="••••••••"
                           autocomplete="current-password"
                           [readonly]="isLoading">
                    <button mat-icon-button
                            matSuffix
                            type="button"
                            (click)="togglePasswordVisibility()"
                            [disabled]="isLoading"
                            class="toggle-password">
                      <mat-icon class="suffix-icon">
                        {{ hidePassword ? 'visibility_off' : 'visibility' }}
                      </mat-icon>
                    </button>
                    <mat-error *ngIf="loginForm.get('password')?.hasError('required')">
                      Mot de passe requis
                    </mat-error>
                    <mat-error *ngIf="loginForm.get('password')?.hasError('minlength')">
                      Minimum 8 caractères
                    </mat-error>
                  </mat-form-field>
                </div>

                <!-- Options -->
                <div class="form-options">
                  <mat-checkbox formControlName="rememberMe"
                                [disabled]="isLoading"
                                class="modern-checkbox">
                    Se souvenir de moi
                  </mat-checkbox>
                  <a class="forgot-link" tabindex="0">
                    Mot de passe oublié ?
                  </a>
                </div>

                <!-- Submit button -->
                <button mat-raised-button
                        type="submit"
                        class="submit-button"
                        [disabled]="!loginForm.valid || isLoading">

                  <mat-spinner *ngIf="isLoading"
                               diameter="20"
                               class="button-spinner">
                  </mat-spinner>

                  <span *ngIf="!isLoading" class="button-content">
                    <mat-icon>login</mat-icon>
                    Accéder au Back Office
                  </span>

                  <span *ngIf="isLoading" class="loading-text">
                    Authentification en cours...
                  </span>
                </button>

              </form>

              <!-- Divider -->
              <div class="divider-section">
                <mat-divider></mat-divider>
                <span class="divider-text">ou</span>
                <mat-divider></mat-divider>
              </div>

              <!-- Footer links -->
              <div class="card-footer">
                <a href="http://localhost:4200/login"
                   class="panel-link">
                  <mat-icon>person</mat-icon>
                  <span>Accès Panéliste</span>
                  <mat-icon class="arrow-icon">arrow_forward</mat-icon>
                </a>
              </div>

            </div>

            <!-- Info footer -->
            <div class="info-footer">
              <div class="info-item">
                <mat-icon>shield</mat-icon>
                <span>Connexion sécurisée SSL</span>
              </div>
              <div class="info-item">
                <mat-icon>schedule</mat-icon>
                <span>{{ currentTime | date:'HH:mm' }}</span>
              </div>
              <div class="info-item">
                <mat-icon>verified</mat-icon>
                <span>v2.0.0</span>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  `,
  styles: [`
    /* ========================================
       VARIABLES & BASE
       ======================================== */
    :host {
      --primary-orange: #f97316;
      --primary-dark: #ea580c;
      --primary-light: #fb923c;
      --text-dark: #1f2937;
      --text-gray: #6b7280;
      --text-light: #9ca3af;
      --bg-white: #ffffff;
      --bg-light: #f9fafb;
      --glass-bg: rgba(255, 255, 255, 0.85);
      --glass-border: rgba(255, 255, 255, 0.3);
      --shadow-sm: 0 2px 8px rgba(0, 0, 0, 0.08);
      --shadow-md: 0 4px 20px rgba(0, 0, 0, 0.12);
      --shadow-lg: 0 20px 60px rgba(0, 0, 0, 0.15);
      --radius-md: 12px;
      --radius-lg: 16px;
      --radius-xl: 24px;
    }

    /* ========================================
       LAYOUT PRINCIPAL
       ======================================== */
    .admin-login-wrapper {
      position: relative;
      display: flex;
      min-height: 100vh;
      overflow: hidden;
    }

    /* Background */
    .background-layer {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 0;
    }

    .gradient-primary {
      position: absolute;
      inset: 0;
      background: linear-gradient(135deg,
        #f97316 0%,
        #fb923c 50%,
        #fdba74 100%
      );
      opacity: 1;
    }

    .pattern-african {
      position: absolute;
      inset: 0;
      background-image:
        repeating-linear-gradient(
            45deg,
            transparent,
            transparent 35px,
            rgba(255, 255, 255, 0.03) 35px,
            rgba(255, 255, 255, 0.03) 70px
        ),
        repeating-linear-gradient(
            -45deg,
            transparent,
            transparent 35px,
            rgba(255, 255, 255, 0.03) 35px,
            rgba(255, 255, 255, 0.03) 70px
        );
      opacity: 0.6;
    }

    /* Formes flottantes */
    .floating-shapes {
      position: absolute;
      inset: 0;
      overflow: hidden;
    }

    .shape {
      position: absolute;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.1);
      backdrop-filter: blur(60px);
      animation: float 20s infinite ease-in-out;
    }

    .shape-1 {
      width: 400px;
      height: 400px;
      top: -100px;
      left: -100px;
      animation-delay: 0s;
    }

    .shape-2 {
      width: 300px;
      height: 300px;
      bottom: -80px;
      right: 10%;
      animation-delay: 5s;
    }

    .shape-3 {
      width: 250px;
      height: 250px;
      top: 50%;
      left: 20%;
      animation-delay: 10s;
    }

    @keyframes float {
      0%, 100% {
        transform: translate(0, 0) scale(1);
      }
      33% {
        transform: translate(30px, -30px) scale(1.1);
      }
      66% {
        transform: translate(-20px, 20px) scale(0.9);
      }
    }

    /* Container principal */
    .login-container {
      position: relative;
      z-index: 1;
      display: flex;
      width: 100%;
      max-width: 1600px;
      margin: 0 auto;
    }

    /* ========================================
       SECTION BRANDING (GAUCHE)
       ======================================== */
    .branding-section {
      flex: 1;
      display: flex;
      align-items: center;
      padding: 4rem;
      color: white;
    }

    .branding-content {
      max-width: 600px;
      animation: fadeInLeft 0.8s ease-out;
    }

    @keyframes fadeInLeft {
      from {
        opacity: 0;
        transform: translateX(-30px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }

    /* Brand header */
    .brand-header {
      display: flex;
      align-items: center;
      gap: 1.5rem;
      margin-bottom: 3rem;
    }

    .logo-circle {
      width: 80px;
      height: 80px;
      border-radius: 20px;
      background: rgba(255, 255, 255, 0.2);
      backdrop-filter: blur(10px);
      border: 2px solid rgba(255, 255, 255, 0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);

      .logo-icon {
        font-size: 40px;
        width: 40px;
        height: 40px;
        color: white;
      }
    }

    .brand-text {
      .brand-title {
        font-size: 2.5rem;
        font-weight: 700;
        margin: 0 0 0.5rem 0;
        text-shadow: 0 2px 20px rgba(0, 0, 0, 0.2);
      }

      .brand-subtitle {
        font-size: 1.125rem;
        margin: 0;
        opacity: 0.95;
        font-weight: 500;
      }
    }

    /* Features list */
    .features-list {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
      margin-bottom: 3rem;
    }

    .feature-item {
      display: flex;
      align-items: flex-start;
      gap: 1rem;
      padding: 1.5rem;
      background: rgba(255, 255, 255, 0.1);
      backdrop-filter: blur(10px);
      border-radius: var(--radius-lg);
      border: 1px solid rgba(255, 255, 255, 0.2);
      transition: all 0.3s ease;

      &:hover {
        background: rgba(255, 255, 255, 0.15);
        transform: translateX(8px);
      }
    }

    .feature-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.2);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      mat-icon {
        color: white;
        font-size: 24px;
      }
    }

    .feature-text {
      h3 {
        font-size: 1.125rem;
        font-weight: 600;
        margin: 0 0 0.25rem 0;
      }

      p {
        font-size: 0.9375rem;
        margin: 0;
        opacity: 0.9;
        line-height: 1.5;
      }
    }

    /* Stats */
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1rem;
    }

    .stat-card {
      padding: 1.5rem;
      background: rgba(255, 255, 255, 0.1);
      backdrop-filter: blur(10px);
      border-radius: var(--radius-md);
      border: 1px solid rgba(255, 255, 255, 0.2);
      text-align: center;

      .stat-value {
        font-size: 1.875rem;
        font-weight: 700;
        margin-bottom: 0.25rem;
      }

      .stat-label {
        font-size: 0.875rem;
        opacity: 0.9;
      }
    }

    /* ========================================
       SECTION FORMULAIRE (DROITE)
       ======================================== */
    .form-section {
      flex: 0 0 580px;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      background: rgba(255, 255, 255, 0.05);
      backdrop-filter: blur(20px);
    }

    .form-container {
      width: 100%;
      max-width: 480px;
      animation: fadeInRight 0.8s ease-out;
    }

    @keyframes fadeInRight {
      from {
        opacity: 0;
        transform: translateX(30px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }

    /* Glass card */
    .glass-card {
      background: var(--glass-bg);
      backdrop-filter: blur(40px);
      border-radius: var(--radius-xl);
      padding: 2.5rem;
      box-shadow: var(--shadow-lg);
      border: 1px solid var(--glass-border);
      transition: all 0.3s ease;

      &:hover {
        box-shadow: 0 25px 80px rgba(0, 0, 0, 0.2);
      }

      &.loading {
        pointer-events: none;
        opacity: 0.9;
      }
    }

    /* Card header */
    .card-header {
      text-align: center;
      margin-bottom: 2rem;
    }

    .header-icon {
      width: 64px;
      height: 64px;
      margin: 0 auto 1rem;
      background: linear-gradient(135deg, var(--primary-orange), var(--primary-light));
      border-radius: var(--radius-lg);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 24px rgba(249, 115, 22, 0.3);

      mat-icon {
        font-size: 32px;
        width: 32px;
        height: 32px;
        color: white;
      }
    }

    .header-title {
      font-size: 1.75rem;
      font-weight: 700;
      color: var(--text-dark);
      margin: 0 0 0.5rem 0;
    }

    .header-description {
      font-size: 0.9375rem;
      color: var(--text-gray);
      margin: 0;
    }

    /* Security alert */
    .security-alert {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 1rem 1.25rem;
      background: rgba(249, 115, 22, 0.08);
      border: 1px solid rgba(249, 115, 22, 0.2);
      border-radius: var(--radius-md);
      margin-bottom: 2rem;

      .alert-icon {
        color: var(--primary-orange);
        font-size: 24px;
        flex-shrink: 0;
      }

      .alert-content {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;

        strong {
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--text-dark);
        }

        span {
          font-size: 0.8125rem;
          color: var(--text-gray);
        }
      }
    }

    /* Form */
    .login-form {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .form-label {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.875rem;
      font-weight: 600;
      color: var(--text-dark);

      mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
        color: var(--primary-orange);
      }
    }

    /* Material overrides */
    ::ng-deep .modern-field {
      width: 100%;

      .mat-mdc-form-field-focus-overlay {
        background: transparent;
      }

      .mat-mdc-text-field-wrapper {
        background: var(--bg-white);
        border-radius: var(--radius-md);
      }

      .mdc-notched-outline {
        .mdc-notched-outline__leading,
        .mdc-notched-outline__notch,
        .mdc-notched-outline__trailing {
          border-color: #e5e7eb;
          border-width: 2px;
        }
      }

      &.mat-focused .mdc-notched-outline {
        .mdc-notched-outline__leading,
        .mdc-notched-outline__notch,
        .mdc-notched-outline__trailing {
          border-color: var(--primary-orange);
        }
      }

      .mdc-text-field__input {
        color: var(--text-dark);
        font-weight: 500;

        &::placeholder {
          color: var(--text-light);
        }
      }

      .suffix-icon {
        color: var(--text-gray);
      }
    }

    .toggle-password {
      mat-icon {
        font-size: 20px;
      }
    }

    /* Form options */
    .form-options {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin: -0.5rem 0 0.5rem;
    }

    .modern-checkbox {
      ::ng-deep .mdc-checkbox__background {
        border-color: var(--text-light);
      }

      ::ng-deep .mdc-checkbox--selected .mdc-checkbox__background {
        background-color: var(--primary-orange);
        border-color: var(--primary-orange);
      }
    }

    .forgot-link {
      font-size: 0.875rem;
      color: var(--primary-orange);
      text-decoration: none;
      font-weight: 500;
      cursor: pointer;
      transition: color 0.2s;

      &:hover {
        color: var(--primary-dark);
        text-decoration: underline;
      }
    }

    /* Submit button */
    .submit-button {
      width: 100%;
      height: 56px;
      background: linear-gradient(135deg, var(--primary-orange), var(--primary-light));
      color: white;
      font-size: 1rem;
      font-weight: 600;
      border-radius: var(--radius-md);
      border: none;
      box-shadow: 0 4px 16px rgba(249, 115, 22, 0.3);
      transition: all 0.3s ease;
      position: relative;
      overflow: hidden;

      &::before {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(135deg, var(--primary-dark), var(--primary-orange));
        opacity: 0;
        transition: opacity 0.3s;
      }

      &:hover:not(:disabled)::before {
        opacity: 1;
      }

      &:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 8px 28px rgba(249, 115, 22, 0.4);
      }

      &:disabled {
        background: #e5e7eb;
        color: #9ca3af;
        box-shadow: none;
      }

      .button-content,
      .loading-text {
        position: relative;
        z-index: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
      }

      .loading-text {
        font-size: 0.9375rem;
      }

      .button-spinner {
        position: relative;
        z-index: 1;
      }
    }

    /* Divider */
    .divider-section {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin: 2rem 0 1.5rem;

      mat-divider {
        flex: 1;
      }

      .divider-text {
        font-size: 0.875rem;
        color: var(--text-gray);
        font-weight: 500;
      }
    }

    /* Card footer */
    .card-footer {
      display: flex;
      justify-content: center;
    }

    .panel-link {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.875rem 1.5rem;
      background: rgba(249, 115, 22, 0.05);
      border: 1.5px solid rgba(249, 115, 22, 0.2);
      border-radius: var(--radius-md);
      color: var(--primary-orange);
      text-decoration: none;
      font-weight: 600;
      font-size: 0.9375rem;
      transition: all 0.3s ease;

      &:hover {
        background: rgba(249, 115, 22, 0.1);
        border-color: var(--primary-orange);
        transform: translateY(-2px);
      }

      mat-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
      }

      .arrow-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }
    }

    /* Info footer */
    .info-footer {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 2rem;
      margin-top: 2rem;
      padding: 1rem;
    }

    .info-item {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      color: rgba(255, 255, 255, 0.8);
      font-size: 0.8125rem;

      mat-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
        opacity: 0.8;
      }
    }

    /* ========================================
       RESPONSIVE
       ======================================== */

    /* Tablettes (portrait) */
    @media (max-width: 1200px) {
      .branding-section {
        padding: 3rem 2rem;
      }

      .features-list {
        gap: 1rem;
      }

      .stat-card {
        padding: 1rem;

        .stat-value {
          font-size: 1.5rem;
        }
      }
    }

    /* Tablettes (paysage) */
    @media (max-width: 1024px) {
      .login-container {
        flex-direction: column;
      }

      .branding-section {
        flex: none;
        padding: 3rem 2rem 2rem;
      }

      .branding-content {
        max-width: 100%;
      }

      .brand-header {
        margin-bottom: 2rem;
      }

      .features-list {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 1rem;
        margin-bottom: 2rem;
      }

      .stats-grid {
        max-width: 600px;
        margin: 0 auto;
      }

      .form-section {
        flex: none;
        padding: 2rem;
        background: rgba(255, 255, 255, 0.08);
      }
    }

    /* Mobile */
    @media (max-width: 768px) {
      .branding-section {
        padding: 2rem 1.5rem 1.5rem;
      }

      .brand-header {
        flex-direction: column;
        text-align: center;
        gap: 1rem;

        .brand-text .brand-title {
          font-size: 2rem;
        }
      }

      .features-list {
        grid-template-columns: 1fr;
      }

      .feature-item {
        padding: 1rem;
      }

      .stats-grid {
        gap: 0.75rem;

        .stat-card {
          padding: 0.875rem;

          .stat-value {
            font-size: 1.25rem;
          }

          .stat-label {
            font-size: 0.75rem;
          }
        }
      }

      .form-section {
        padding: 1.5rem;
      }

      .glass-card {
        padding: 2rem 1.5rem;
      }

      .card-header {
        margin-bottom: 1.5rem;
      }

      .header-title {
        font-size: 1.5rem;
      }

      .login-form {
        gap: 1.25rem;
      }

      .info-footer {
        flex-wrap: wrap;
        gap: 1rem;
      }
    }

    /* Petits mobiles */
    @media (max-width: 480px) {
      .logo-circle {
        width: 64px;
        height: 64px;

        .logo-icon {
          font-size: 32px;
          width: 32px;
          height: 32px;
        }
      }

      .brand-text .brand-title {
        font-size: 1.75rem;
      }

      .brand-text .brand-subtitle {
        font-size: 1rem;
      }

      .glass-card {
        padding: 1.5rem;
      }

      .header-icon {
        width: 56px;
        height: 56px;

        mat-icon {
          font-size: 28px;
          width: 28px;
          height: 28px;
        }
      }

      .submit-button {
        height: 52px;
        font-size: 0.9375rem;
      }

      .form-options {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.75rem;
      }
    }

    /* Desktop large */
    @media (min-width: 1600px) {
      .branding-section {
        padding: 5rem;
      }

      .brand-text .brand-title {
        font-size: 3rem;
      }

      .form-section {
        flex: 0 0 640px;
      }

      .form-container {
        max-width: 540px;
      }
    }
  `]
})
export class AdminLoginComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private snackBar = inject(MatSnackBar);
  private loadingService = inject(LoadingService);
  private destroy$ = new Subject<void>();

  loginForm!: FormGroup;
  isLoading = false;
  hidePassword = true;
  currentTime = new Date();
  returnUrl = '/dashboard';

  ngOnInit(): void {
    this.initializeForm();
    this.setupTimeUpdate();
    this.checkExistingAuth();
    this.getReturnUrl();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForm(): void {
    this.loginForm = this.fb.group({
      login: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      rememberMe: [false]
    });
  }

  private setupTimeUpdate(): void {
    setInterval(() => {
      this.currentTime = new Date();
    }, 1000);
  }

  private checkExistingAuth(): void {
    this.authService.currentUser$.pipe(
      takeUntil(this.destroy$)
    ).subscribe(user => {
      if (user && this.authService.isAdmin()) {
        this.router.navigate([this.returnUrl]);
      }
    });
  }

  private getReturnUrl(): void {
    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/dashboard';
  }

  togglePasswordVisibility(): void {
    this.hidePassword = !this.hidePassword;
  }

  onSubmit(): void {
    if (this.loginForm.valid && !this.isLoading) {
      this.performLogin();
    }
  }

  private performLogin(): void {
    this.isLoading = true;
    this.loadingService.setLoading(true);

    const credentials = {
      login: this.loginForm.get('login')?.value,
      password: this.loginForm.get('password')?.value
    };

    this.authService.login(credentials).pipe(
      takeUntil(this.destroy$),
      switchMap((loginResponse) => {
        const userRole = loginResponse.user.role?.key;
        if (!userRole || !['admin', 'super-admin'].includes(userRole)) {
          throw new Error(`Unauthorized role: ${userRole || 'undefined'}`);
        }

        return this.authService.getProfile().pipe(
          map(fullProfile => ({ loginResponse, fullProfile }))
        );
      })
    ).subscribe({
      next: ({ loginResponse, fullProfile }) => {
        this.handleLoginSuccess(fullProfile);
      },
      error: (error) => {
        this.handleLoginError(error);
      },
      complete: () => {
        this.isLoading = false;
        this.loadingService.setLoading(false);
      }
    });
  }

  private handleLoginSuccess(user: any): void {
    const userRole = user.role?.key;

    if (!userRole || !['admin', 'super-admin'].includes(userRole)) {
      this.handleUnauthorizedAccess(user);
      return;
    }

    const permissionsCount = user.role?.permissions?.length || 0;
    if (permissionsCount === 0) {
      this.snackBar.open(
        '⚠️ Attention: Aucune permission trouvée pour cet administrateur.',
        'Fermer',
        { duration: 6000, panelClass: ['warning-snackbar'] }
      );
    }

    this.showSuccessMessage(user);
    this.navigateToDestination();
  }

  private handleUnauthorizedAccess(user: any): void {
    this.authService.logout().subscribe();

    const roleName = user.role?.name || 'Utilisateur sans rôle';

    this.snackBar.open(
      `🚫 Accès refusé. Ce compte (${roleName}) n'a pas les permissions administrateur requises.`,
      'Fermer',
      { duration: 8000, panelClass: ['error-snackbar'] }
    );

    setTimeout(() => {
      const confirmRedirect = confirm(
        'Souhaitez-vous être redirigé vers l\'interface panéliste ?'
      );
      if (confirmRedirect) {
        window.location.href = 'http://localhost:4200/login';
      }
    }, 3000);
  }

  private showSuccessMessage(user: any): void {
    const roleLabel = user.role?.name || 'Administrateur';
    const permissionsCount = user.role?.permissions?.length || 0;

    this.snackBar.open(
      `👑 Bienvenue ${user.firstname} ! Accès ${roleLabel} confirmé (${permissionsCount} permissions).`,
      'Fermer',
      { duration: 4000, panelClass: ['success-snackbar'] }
    );
  }

  private navigateToDestination(): void {
    setTimeout(() => {
      this.router.navigate([this.returnUrl]);
    }, 1000);
  }

  private handleLoginError(error: any): void {
    let errorMessage = 'Erreur de connexion administrateur';
    let duration = 6000;

    switch (error.status) {
      case 401:
        errorMessage = '🔐 Identifiants administrateur incorrects';
        break;
      case 403:
        errorMessage = '🚫 Permissions administrateur insuffisantes';
        break;
      case 429:
        errorMessage = '⏱️ Trop de tentatives de connexion. Veuillez patienter.';
        duration = 8000;
        break;
      case 0:
        errorMessage = '🌐 Impossible de contacter le serveur';
        break;
      default:
        if (typeof error === 'string') {
          errorMessage = error;
        } else if (error.error?.message) {
          errorMessage = error.error.message;
        }
    }

    this.snackBar.open(errorMessage, 'Fermer', {
      duration: duration,
      panelClass: ['error-snackbar']
    });

    if ('vibrate' in navigator) {
      navigator.vibrate([200, 100, 200]);
    }
  }
}
