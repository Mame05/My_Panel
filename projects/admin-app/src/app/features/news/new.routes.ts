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
    title: 'Dashboard Actualités'
  },

   // Liste des articles 
  {
    path: 'articles',
    loadComponent: () => import('./articles/article-management/article-management')
      .then(m => m.ArticleManagement),
    title: 'Liste des Articles '
  },

  // Ajouter un article 
  {
    path: 'articles/create',
    loadComponent: () => import('./articles/article-form/article-form')
      .then(m => m.ArticleForm),
    title: 'Créer un article'
  },

  // Détail d'un article 
  {
    path: 'articles/:id',
    loadComponent: () => import('./articles/article-detail/article-detail')
      .then(m => m.ArticleDetail),
    title: 'Détail d\'un article'
  },

  // Modifier un article 
  {
    path: 'articles/:id/edit',
    loadComponent: () => import('./articles/article-form/article-form')
      .then(m => m.ArticleForm),
    title: 'Modifier un article'
  },

]