// ================================================================
//  ROUTES - CONFIGURATION
// ================================================================
// Fichier: projects/admin-app/src/app/features/news/new.routes.ts

import { Routes } from '@angular/router';

export const NEW_ROUTES: Routes = [
    // Dasboard de news
  {
    path: '',
    loadComponent: () => import('./dashboard/dashboard')
      .then(m => m.Dashboard),
    title: 'Dashboard News'
  },

   // Liste des articles 
  {
    path: 'articles',
    loadComponent: () => import('./articles/article-management/article-management')
      .then(m => m.ArticleManagement),
    title: 'Dashboard News'
  },

]