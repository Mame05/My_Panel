// ================================================================
// APP ROUTES - Avec ProfileCompletionGuard
// projects/panel-app/src/app/app.routes.ts
// ================================================================

import { Routes } from '@angular/router';
import { AuthGuard } from '@admin/guards/auth.guard';
import { ProfileCompletionGuard } from './core/guards/profile-completion.guard';
import { ResponsiveLayoutComponent } from '@panel/core/layouts/responsive-layout/responsive-layout.component';

export const routes: Routes = [
  // Redirection par défaut → HOME
  {
    path: '',
    redirectTo: '/home',
    pathMatch: 'full'
  },

  // ===== ROUTES PUBLIQUES (AUTH) =====

  // Login
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login.component')
      .then(m => m.LoginComponent),
    title: 'Connexion - Afrik Survey Panel'
  },

  // Register
  {
    path: 'register',
    loadComponent: () => import('./auth/register/register.component')
      .then(m => m.RegisterComponent),
    title: 'Inscription - Afrik Survey Panel'
  },

  // Code OTP
  {
    path: 'otp',
    loadComponent: () => import('./auth/otp/otp')
      .then(m => m.Otp),
    title: 'Code OTP - Afrik Survey'
  },

  // Mot de passe oublié
  {
    path: 'forgot-password',
    loadComponent: () => import('./auth/forgot-password/forgot-password')
      .then(m => m.ForgotPassword),
    title: 'Mot de passe oublié - Afrik Survey'
  },

  // Réinitialisation mot de passe
  {
    path: 'reset-password-otp',
    loadComponent: () => import('./auth/reset-password/reset-password')
      .then(m => m.ResetPassword),
    title: 'Réinitialisation mot de passe - Afrik Survey'
  },

  // ===== COMPLETE PROFILE (PROTÉGÉ MAIS SANS GUARD) =====

  {
    path: 'complete-profile',
    loadComponent: () => import('./features/profile/complete-profile.component')
      .then(m => m.CompleteProfileComponent),
    canActivate: [AuthGuard], // ✅ Auth requis MAIS PAS ProfileCompletionGuard (sinon boucle)
    title: 'Compléter mon profil - Afrik Survey'
  },

  // ===== ROUTES PROTÉGÉES AVEC LAYOUT ET GUARD =====

  {
    path: '',
    loadComponent: () => import('./core/layouts/responsive-layout/responsive-layout.component')
      .then(m => m.ResponsiveLayoutComponent),
    canActivate: [AuthGuard, ProfileCompletionGuard], // ✅ LES 2 GUARDS
    children: [
      // Home
      {
        path: 'home',
        loadComponent: () => import('./features/home/home.component')
          .then(m => m.HomeComponent),
        title: 'Accueil - Afrik Survey'
      },

      // Dashboard
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component')
          .then(m => m.DashboardComponent),
        title: 'Dashboard - Afrik Survey'
      },

      // Profile
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile.component')
          .then(m => m.ProfileComponent),
        title: 'Mon Profil - Afrik Survey'
      },

      // Surveys
      {
        path: 'surveys',
        loadChildren: () => import('./features/surveys/surveys.routes')
          .then(m => m.surveysRoutes),
        title: 'Sondages - Afrik Survey'
      },

      // Analysis
      {
        path: 'analysis',
        loadChildren: () => import('./features/analysis/analysis.routes')
          .then(m => m.analysisRoutes),
        title: 'Analyses - Afrik Survey'
      },

      // Rewards
      {
        path: 'rewards',
        loadChildren: () => import('./features/rewards/rewards.routes')
          .then(m => m.rewardsRoutes),
        title: 'Récompenses - Afrik Survey'
      },

      // Payments
      {
        path: 'payments',
        loadComponent: () => import('./features/payments/my-payments.component')
          .then(m => m.MyPaymentsComponent),
        title: 'Mes Paiements - Afrik Survey'
      },

      // Referral
      {
        path: 'referral',
        loadComponent: () => import('./features/referral/referral/referral')
          .then(m => m.Referral),
        title: 'Partage du lien - Afrik Survey'
      },

      // News / Actualités
      {
        path: 'news',
        loadChildren: () => import('./features/news/news.routes')
          .then(m => m.NEWS_ROUTES),
        title: 'Actualités - Afrik Survey'
      },

      {
        path: 'activities',
        loadChildren: () =>
          import('./features/activities/activities.routes').then(m => m.ACTIVITIES_ROUTES),
      },

    ]
  },

  // ===== FALLBACK =====

  {
    path: '**',
    redirectTo: '/login'
  }
];
