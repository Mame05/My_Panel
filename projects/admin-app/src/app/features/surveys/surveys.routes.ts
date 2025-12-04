// ================================================================
// SURVEYS ROUTES - CONFIGURATION
// ================================================================
// Fichier: projects/admin-app/src/app/features/surveys/surveys.routes.ts

import { Routes } from '@angular/router';

export const SURVEYS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./surveys-liste/surveys-list.component').then(c => c.SurveysListComponent),
    data: {
      title: 'Gestion des Sondages',
      permissions: ['surveys.read']
    }
  },
   
   /* GESTION CATEGORIES DES SONDAGES  */

   // Liste des catégories
  {
    path: 'categories',
    loadComponent: () => import('./categories/categorie-list/categorie-list')
      .then(c => c.CategorieList),
    data: {
      title: 'Gestion des Catégories des sondages',
      permissions: ['surveys.read']
    }
  },

  // Ajout de catégorie
  {
    path: 'categories/create',
    loadComponent: () => import('./categories/categorie-create/categorie-create')
      .then(c => c.CategorieCreate),
    data: {
      title: 'Ajouter une catégorie',
      permissions: ['surveys.read']
    }
  },

  // Modification de catégorie
  {
    path: 'categories/:id/edit',
    loadComponent: () => import('./categories/categorie-edit/categorie-edit')
      .then(c => c.CategorieEdit),
    data: {
      title: 'Modifier une catégorie',
      permissions: ['surveys.read']
    }
  },
  

  {
    path: 'analytics',
    loadComponent: () => import('./survey-analytics/survey-analytics.component')
      .then(m => m.SurveyAnalyticsComponent),
    title: 'Analytics Sondages',
    data: { permissions: ['surveys.read'] }
  },

  {
    path: 'dashboard',
    loadComponent: () => import('./survey-dashboard/survey-dashboard.component')
      .then(m => m.SurveyDashboardComponent),
    title: 'Dashboard Sondages',
    data: { permissions: ['surveys.read'] }
  },

  {
    path: 'budget',
    loadComponent: () => import('./survey-budget/survey-budget.component')
      .then(m => m.SurveyBudgetComponent),
    title: 'Budget & Coûts',
    data: { permissions: ['payments.read'] }
  },

  {
    path: 'all-responses',
    loadComponent: () => import('./survey-all-responses/survey-all-responses.component')
      .then(m => m.SurveyAllResponsesComponent),
    title: 'Réponses',
    data: { permissions: ['surveys.read'] }
  },



  {
    path: 'new',
    loadComponent: () => import('./survey-edit/survey-edit.component')
      .then(m => m.SurveyEditComponent),
    title: 'Nouveau sondage'
  },

  // NOUVELLE ROUTE POUR MODIFIER
  {
    path: ':id/edit',
    loadComponent: () => import('./survey-edit/survey-edit.component')
      .then(m => m.SurveyEditComponent),
    title: 'Modifier le sondage',
    data: {
      permissions: ['surveys.update']
    }
  },

  {
    path: ':id',
    loadComponent: () => import('./survey-detail/survey-detail.component')
      .then(m => m.SurveyDetailComponent),
    title: 'Détails sondage',
    data: {
      permissions: ['surveys.read']
    }
  },




];
