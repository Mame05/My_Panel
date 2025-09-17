
// ================================================================
// SOCIAL MODULE ROUTING - AFRIK SURVEY V2
// ================================================================
// Fichier: projects/admin-app/src/app/features/social/social.routes.ts

import { Routes } from '@angular/router';

export const SOCIAL_ROUTES: Routes = [
  {
    path: '',
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./social-dashboard/social-dashboard.component')
          .then(m => m.SocialDashboardComponent),
        title: 'Social - Dashboard'
      },
      {
        path: 'comments',
        loadComponent: () => import('./social-comments/social-comments.component')
          .then(m => m.SocialCommentsComponent),
        title: 'Social - Commentaires'
      },

    ]
  }
];
