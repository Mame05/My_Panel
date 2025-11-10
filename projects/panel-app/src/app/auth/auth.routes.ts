// ================================================================
// AUTH ROUTES - PANEL APP
// ================================================================
// Fichier: projects/panel-app/src/app/auth/auth.routes.ts

import { Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  {
    path: '',
    children: [

      // Connexion
      {
        path: 'login',
        loadComponent: () => import('./login/login.component')
          .then(m => m.LoginComponent),
        title: 'Connexion - Afrik Survey'
      },
      
      // Inscription
      {
        path: 'register',
        loadComponent: () => import('./register/register.component')
          .then(m => m.RegisterComponent),
        title: 'Inscription - Afrik Survey'
      },
      
       // Code otp
      {
        path: 'otp',
        loadComponent: () => import('./otp/otp')
          .then(m => m.Otp),
        title: 'Code OTP - Afrik Survey'
      },

      // Mot de passe oublié
      {
        path: 'forgot-password',
        loadComponent: () => import('./forgot-password/forgot-password')
          .then(m => m.ForgotPassword ),
        title: 'Mot de passe oublié - Afrik Survey'
      },

      // Initialisation mot de passe
      {
        path: 'reset-password-otp',
        loadComponent: () => import('./reset-password/reset-password')
          .then(m => m.ResetPassword ),
        title: 'Initialisation mot de passe oublié - Afrik Survey'
      },

      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full'
      }
    ]
  }
];
