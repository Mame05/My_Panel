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
