// ================================================================
// REWARDS ROUTES - PANEL APP
// ================================================================
// Fichier: projects/panel-app/src/app/features/rewards/rewards.routes.ts

import { Routes } from '@angular/router';

export const rewardsRoutes: Routes = [
  // Redirection par défaut vers My Badges
  {
    path: '',
    redirectTo: 'badges',
    pathMatch: 'full'
  },

  // My Badges - Page principale
  {
    path: 'badges',
    loadComponent: () => import('./pages/my-badges/my-badges.component')
      .then(m => m.MyBadgesComponent),
    title: 'Mes Badges - Afrik Survey'
  },

];
