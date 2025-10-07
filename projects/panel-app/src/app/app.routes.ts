// ================================================================
// APP ROUTES - PANEL APP (SIMPLIFIÉ)
// ================================================================
// Fichier: projects/panel-app/src/app/app.routes.ts

import { Routes } from '@angular/router';
import {AuthGuard} from '@admin/guards/auth.guard';
import {ResponsiveLayoutComponent} from '@panel/core/layouts/responsive-layout/responsive-layout.component';

export const routes: Routes = [
  // Redirection par défaut
  {
    path: '',
    redirectTo: '/dashboard',
    pathMatch: 'full'
  },

  // Login direct (pas de /auth/login)
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login.component')
      .then(m => m.LoginComponent),
    title: 'Connexion - Afrik Survey Panel'
  },
  {
    path: 'register',
    loadComponent: () => import('./auth/register/register.component')
      .then(m => m.RegisterComponent),
    title: 'Inscription - Afrik Survey Panel'
  },

  // Code otp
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
      .then(m => m.ForgotPassword ),
    title: 'Mot de passe oublié - Afrik Survey'
  },

  // Initialisation mot de passe
  {
    path: 'reset-password',
    loadComponent: () => import('./auth/reset-password/reset-password')
        .then(m => m.ResetPassword ),
    title: 'Initialisation mot de passe oublié - Afrik Survey'
  },

  // Routes protégées avec layout
  {
    path: '',
    loadComponent: () => import('./core/layouts/responsive-layout/responsive-layout.component')
      .then(m => m.ResponsiveLayoutComponent),
    canActivate: [AuthGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component')
          .then(m => m.DashboardComponent)
      },
      {
        path: 'surveys',
        loadChildren: () => import('./features/surveys/surveys.routes')
          .then(m => m.surveysRoutes),
        title: 'Sondages'
      },
    ]
  },

  // Fallback
  {
    path: '**',
    redirectTo: '/login'
  }
];
