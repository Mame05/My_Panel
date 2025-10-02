// ================================================================
// AUTH ROUTES - PANEL APP
// ================================================================
// Fichier: projects/panel-app/src/app/auth/auth.routes.ts

import { Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  {
    path: '',
    children: [
      {
        path: 'login',
        loadComponent: () => import('./login/login.component')
          .then(m => m.LoginComponent),
        title: 'Connexion - Afrik Survey'
      },

      {
        path: 'register',
        loadComponent: () => import('./register/register.component')
          .then(m => m.RegisterComponent),
        title: 'Inscription - Afrik Survey'
      },

      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full'
      }
    ]
  }
];
