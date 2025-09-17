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
import {map, switchMap} from 'rxjs/operators';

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
    <div class="admin-login-container">
      <!-- Background animé -->
      <div class="admin-background">
        <div class="bg-animation"></div>
        <div class="bg-grid"></div>
      </div>

      <!-- Card de connexion -->
      <mat-card class="admin-login-card" [class.loading]="isLoading">

        <!-- Header -->
        <mat-card-header class="login-header">
          <div mat-card-avatar class="admin-avatar">
            <mat-icon>admin_panel_settings</mat-icon>
          </div>
          <div class="header-content">
            <mat-card-title>Administration</mat-card-title>
            <mat-card-subtitle>Afrik Survey - Interface Admin</mat-card-subtitle>
          </div>
        </mat-card-header>

        <mat-divider></mat-divider>

        <!-- Formulaire -->
        <mat-card-content class="login-content">

          <!-- Warning sécurité -->
          <div class="security-warning">
            <mat-icon>security</mat-icon>
            <div class="warning-text">
              <strong>Accès Sécurisé</strong>
              <span>Interface réservée aux administrateurs autorisés</span>
            </div>
          </div>

          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="login-form">

            <!-- Email -->
            <mat-form-field appearance="outline" class="form-field">
              <mat-label>Email Administrateur</mat-label>
              <input matInput
                     type="email"
                     formControlName="login"
                     placeholder="admin@afriksurvey.com"
                     autocomplete="username"
                     [readonly]="isLoading">
              <mat-icon matSuffix color="primary">admin_panel_settings</mat-icon>
              <mat-error *ngIf="loginForm.get('login')?.hasError('required')">
                Email administrateur requis
              </mat-error>
              <mat-error *ngIf="loginForm.get('login')?.hasError('email')">
                Format email invalide
              </mat-error>
            </mat-form-field>

            <!-- Mot de passe -->
            <mat-form-field appearance="outline" class="form-field">
              <mat-label>Mot de passe Admin</mat-label>
              <input matInput
                     [type]="hidePassword ? 'password' : 'text'"
                     formControlName="password"
                     autocomplete="current-password"
                     [readonly]="isLoading">
              <button mat-icon-button
                      matSuffix
                      type="button"
                      (click)="togglePasswordVisibility()"
                      [disabled]="isLoading">
                <mat-icon>{{ hidePassword ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              <mat-error *ngIf="loginForm.get('password')?.hasError('required')">
                Mot de passe requis
              </mat-error>
              <mat-error *ngIf="loginForm.get('password')?.hasError('minlength')">
                Minimum 8 caractères
              </mat-error>
            </mat-form-field>

            <!-- Remember me -->
            <div class="form-options">
              <mat-checkbox formControlName="rememberMe" [disabled]="isLoading">
                Se souvenir de moi
              </mat-checkbox>
            </div>

            <!-- Bouton connexion -->
            <button mat-raised-button
                    type="submit"
                    color="primary"
                    class="login-button"
                    [disabled]="!loginForm.valid || isLoading">

              <mat-spinner *ngIf="isLoading" diameter="20" class="button-spinner"></mat-spinner>

              <div class="button-content" *ngIf="!isLoading">
                <mat-icon>admin_panel_settings</mat-icon>
                <span>Accéder au Back Office</span>
              </div>

              <span *ngIf="isLoading" class="loading-text">
                Vérification des permissions...
              </span>
            </button>

          </form>
        </mat-card-content>

        <!-- Footer -->
        <mat-card-actions class="login-actions">
          <div class="action-links">
            <a mat-button
               href="http://localhost:4200/login"
               color="accent"
               class="panel-link">
              <mat-icon>person</mat-icon>
              Espace Panéliste
            </a>

            <a mat-button color="warn">
              <mat-icon>help</mat-icon>
              Mot de passe oublié ?
            </a>
          </div>

          <div class="security-info">
            <mat-icon>info</mat-icon>
            <small>Connexions sécurisées avec authentification multi-facteurs</small>
          </div>
        </mat-card-actions>

      </mat-card>

      <!-- Version info -->
      <div class="version-info">
        <span>Afrik Survey Admin v2.0</span>
        <span>•</span>
        <span>{{ currentTime | date:'medium' }}</span>
      </div>
    </div>
  `,
  styles: [`
    .admin-login-container {
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      padding: 20px;
      overflow: hidden;
    }

    .admin-background {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%);
      z-index: -2;
    }

    .bg-animation {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background:
        radial-gradient(circle at 20% 50%, rgba(59, 130, 246, 0.15) 0%, transparent 50%),
        radial-gradient(circle at 80% 20%, rgba(168, 85, 247, 0.15) 0%, transparent 50%),
        radial-gradient(circle at 40% 80%, rgba(34, 197, 94, 0.15) 0%, transparent 50%);
      animation: float 20s ease-in-out infinite;
    }

    .bg-grid {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-image:
        linear-gradient(rgba(59, 130, 246, 0.03) 1px, transparent 1px),
        linear-gradient(90deg, rgba(59, 130, 246, 0.03) 1px, transparent 1px);
      background-size: 50px 50px;
      opacity: 0.5;
    }

    @keyframes float {
      0%, 100% { transform: translateY(0px) rotate(0deg); }
      33% { transform: translateY(-20px) rotate(1deg); }
      66% { transform: translateY(10px) rotate(-1deg); }
    }

    .admin-login-card {
      width: 100%;
      max-width: 460px;
      border-radius: 24px;
      background: rgba(255, 255, 255, 0.98);
      backdrop-filter: blur(20px);
      box-shadow:
        0 25px 50px rgba(0, 0, 0, 0.25),
        0 0 0 1px rgba(255, 255, 255, 0.2),
        inset 0 1px 0 rgba(255, 255, 255, 0.3);
      border: 1px solid rgba(255, 255, 255, 0.2);
      transition: all 0.3s ease;
      overflow: hidden;

      &.loading {
        pointer-events: none;
        opacity: 0.9;
      }

      &:hover {
        transform: translateY(-2px);
        box-shadow:
          0 35px 70px rgba(0, 0, 0, 0.3),
          0 0 0 1px rgba(255, 255, 255, 0.3);
      }
    }

    .login-header {
      padding: 32px 32px 24px 32px;
      background: linear-gradient(135deg, #667eea, #764ba2);
      color: white;
      margin: -24px -24px 0 -24px;

      .admin-avatar {
        background: rgba(255, 255, 255, 0.2);
        backdrop-filter: blur(10px);
        border: 2px solid rgba(255, 255, 255, 0.3);
        width: 64px;
        height: 64px;

        mat-icon {
          font-size: 32px;
          width: 32px;
          height: 32px;
        }
      }

      .header-content {
        margin-left: 16px;
      }

      mat-card-title {
        color: white;
        font-weight: 700;
        font-size: 28px;
        margin-bottom: 4px;
        text-shadow: 0 2px 4px rgba(0,0,0,0.2);
      }

      mat-card-subtitle {
        color: rgba(255, 255, 255, 0.9);
        font-weight: 500;
        font-size: 16px;
      }
    }

    .login-content {
      padding: 32px !important;
    }

    .security-warning {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 16px 20px;
      background: rgba(251, 146, 60, 0.1);
      border: 1px solid rgba(251, 146, 60, 0.3);
      border-radius: 12px;
      margin-bottom: 32px;

      mat-icon {
        color: #f59e0b;
        font-size: 24px;
        width: 24px;
        height: 24px;
      }

      .warning-text {
        display: flex;
        flex-direction: column;
        gap: 2px;

        strong {
          font-weight: 600;
          color: #92400e;
        }

        span {
          font-size: 13px;
          color: #a16207;
        }
      }
    }

    .login-form {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .form-field {
      width: 100%;

      mat-icon[matSuffix] {
        color: #667eea;
      }
    }

    .form-options {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin: -8px 0 8px 0;
    }

    .login-button {
      width: 100%;
      height: 56px;
      font-size: 16px;
      font-weight: 600;
      border-radius: 12px;
      background: linear-gradient(135deg, #667eea, #764ba2);
      color: white;
      margin-top: 8px;

      &:hover:not(:disabled) {
        background: linear-gradient(135deg, #5a6fd8, #6b439a);
        transform: translateY(-1px);
        box-shadow: 0 8px 25px rgba(102, 126, 234, 0.4);
      }

      &:disabled {
        background: #e2e8f0;
        color: #94a3b8;
      }

      .button-content {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .button-spinner {
        margin-right: 12px;
      }

      .loading-text {
        font-size: 14px;
      }
    }

    .login-actions {
      padding: 24px 32px 32px 32px !important;
      flex-direction: column;
      gap: 16px;

      .action-links {
        display: flex;
        justify-content: space-between;
        align-items: center;
        width: 100%;

        .panel-link {
          background: rgba(102, 126, 234, 0.1);
          border: 1px solid rgba(102, 126, 234, 0.2);
          border-radius: 8px;

          mat-icon {
            margin-right: 6px;
            font-size: 18px;
          }
        }
      }

      .security-info {
        display: flex;
        align-items: center;
        gap: 8px;
        justify-content: center;

        mat-icon {
          font-size: 16px;
          width: 16px;
          height: 16px;
          color: #64748b;
        }

        small {
          color: #64748b;
          font-size: 12px;
        }
      }
    }

    .version-info {
      position: absolute;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      align-items: center;
      gap: 8px;
      color: rgba(255, 255, 255, 0.6);
      font-size: 12px;
    }

    // Responsive
    @media (max-width: 640px) {
      .admin-login-container {
        padding: 16px;
      }

      .admin-login-card {
        max-width: 100%;
      }

      .login-header {
        padding: 24px 24px 20px 24px;

        mat-card-title {
          font-size: 24px;
        }

        mat-card-subtitle {
          font-size: 14px;
        }
      }

      .login-content {
        padding: 24px !important;
      }

      .login-actions {
        padding: 20px 24px 24px 24px !important;

        .action-links {
          flex-direction: column;
          gap: 12px;

          a {
            width: 100%;
            text-align: center;
          }
        }
      }
    }

    // Dark theme
    .dark-theme .admin-login-card {
      background: rgba(30, 41, 59, 0.98);
      color: white;

      .security-warning {
        background: rgba(251, 146, 60, 0.15);
        border-color: rgba(251, 146, 60, 0.4);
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

    console.log('🔐 STARTING LOGIN PROCESS...');

    // 🎯 ÉTAPE 1 : LOGIN + ÉTAPE 2 : RÉCUPÉRER PROFIL COMPLET
    this.authService.login(credentials).pipe(
      takeUntil(this.destroy$),
      // 🔧 FIX : Ajouter switchMap pour charger le profil après login
      switchMap((loginResponse) => {
        console.log('✅ LOGIN SUCCESS - Now fetching full profile with permissions...');

        // Vérifier le rôle admin
        const userRole = loginResponse.user.role?.key;
        if (!userRole || !['admin', 'super-admin'].includes(userRole)) {
          throw new Error(`Unauthorized role: ${userRole || 'undefined'}`);
        }

        // 🚀 CHARGER LE PROFIL COMPLET AVEC PERMISSIONS
        return this.authService.getProfile().pipe(
          map(fullProfile => ({
            loginResponse,
            fullProfile
          }))
        );
      })
    ).subscribe({
      next: ({ loginResponse, fullProfile }) => {
        console.log('✅ FULL PROFILE LOADED WITH PERMISSIONS:', {
          user: fullProfile.email,
          role: fullProfile.role?.key,
          permissions: fullProfile.role?.permissions?.length || 0
        });

        this.handleLoginSuccess(fullProfile);
      },
      error: (error) => {
        console.error('❌ LOGIN PROCESS FAILED:', error);
        this.handleLoginError(error);
      },
      complete: () => {
        this.isLoading = false;
        this.loadingService.setLoading(false);
      }
    });
  }

  private handleLoginSuccess(user: any): void {
    console.log('🎉 LOGIN SUCCESS WITH FULL PROFILE:', {
      email: user.email,
      role: user.role?.key,
      permissions: user.role?.permissions?.length || 0
    });

    const userRole = user.role?.key;

    // Vérification rôle admin
    if (!userRole || !['admin', 'super-admin'].includes(userRole)) {
      this.handleUnauthorizedAccess(user);
      return;
    }

    // ✅ Vérifier que les permissions sont présentes
    const permissionsCount = user.role?.permissions?.length || 0;
    if (permissionsCount === 0) {
      console.error('⚠️ WARNING: Admin user has no permissions!');
      this.snackBar.open(
        '⚠️ Attention: Aucune permission trouvée pour cet administrateur. Contactez le support.',
        'Fermer',
        {
          duration: 6000,
          panelClass: ['warning-snackbar']
        }
      );
    } else {
      console.log('✅ PERMISSIONS LOADED:', `${permissionsCount} permissions found`);
    }

    // ✅ Admin confirmé avec permissions → Accès autorisé
    this.showSuccessMessage(user);
    this.navigateToDestination();
  }


  private handleUnauthorizedAccess(user: any): void {
    this.authService.logout().subscribe();

    const roleName = user.role?.name || 'Utilisateur sans rôle';

    this.snackBar.open(
      `🚫 Accès refusé. Ce compte (${roleName}) n'a pas les permissions administrateur requises.`,
      'Fermer',
      {
        duration: 8000,
        panelClass: ['error-snackbar']
      }
    );

    // Redirection suggérée vers panel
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
      `👑 Bienvenue ${user.firstname} ! Accès ${roleLabel} confirmé (${permissionsCount} permissions chargées).`,
      'Fermer',
      {
        duration: 4000,
        panelClass: ['success-snackbar']
      }
    );
  }

  private navigateToDestination(): void {
    // Navigation avec animation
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

    // Vibration sur mobile pour signaler l'erreur
    if ('vibrate' in navigator) {
      navigator.vibrate([200, 100, 200]);
    }
  }

  debugGetProfile(): void {
    console.log('🧪 MANUAL getProfile TEST...');

    this.authService.getProfile().subscribe({
      next: (profile) => {
        console.log('✅ MANUAL PROFILE SUCCESS:', {
          email: profile.email,
          role: profile.role?.key,
          permissions: profile.role?.permissions?.length || 0
        });
      },
      error: (error) => {
        console.error('❌ MANUAL PROFILE ERROR:', error);
      }
    });
  }


}
