// ================================================================
// ROUTES - SURVEY ANALYSIS (Adapté à votre système)
// projects/admin-app/src/app/features/survey-analysis/survey-analysis.routes.ts
// ================================================================

import { Routes } from '@angular/router';
import { PermissionGuard } from '../../../../../shared-services/src/lib/auth/guards/permission.guard';
import { RouteDebugGuard } from '../../../../../shared-services/src/lib/auth/guards/route-debug.guard';

export const SURVEY_ANALYSIS_ROUTES: Routes = [
  // ==========================================
  // LISTE DES ANALYSES
  // ==========================================
  {
    path: '',
    loadComponent: () =>
      import('./components/analysis-list/analysis-list.component')
        .then(m => m.AnalysisListComponent),
    title: 'Analyses de Sondages - Afrik Survey',
    data: {
      breadcrumb: 'Liste',
      description: 'Toutes les analyses générées par IA'
    }
  },

  // ==========================================
  // DASHBOARD ANALYSES
  // ==========================================
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./components/analysis-dashboard/analysis-dashboard.component')
        .then(m => m.AnalysisDashboardComponent),
    title: 'Dashboard Analyses - Afrik Survey',
    data: {
      breadcrumb: 'Dashboard',
      description: 'Vue d\'ensemble des analyses'
    }
  },

  // ==========================================
  // GÉNÉRATION D'ANALYSES (Permission CREATE)
  // ==========================================
  {
    path: 'generate',
    loadComponent: () =>
      import('./components/analysis-generator/analysis-generator.component')
        .then(m => m.AnalysisGeneratorComponent),
    canActivate: [RouteDebugGuard, PermissionGuard],
    title: 'Générer une Analyse - Afrik Survey',
    data: {
      breadcrumb: 'Générer',
      description: 'Créer une analyse via ChatGPT',
      requiredPermissions: [
        {
          resource: 'survey_analysis',
          actions: ['create'],
          operator: 'OR'
        }
      ]
    }
  },

  // ==========================================
  // BROUILLONS
  // ==========================================
  {
    path: 'drafts',
    loadComponent: () =>
      import('./components/analysis-list/analysis-list.component')
        .then(m => m.AnalysisListComponent),
    title: 'Brouillons - Afrik Survey',
    data: {
      breadcrumb: 'Brouillons',
      description: 'Analyses non publiées',
      filterDrafts: true
    }
  },

  // ==========================================
  // DÉTAIL D'UNE ANALYSE
  // ==========================================
  {
    path: ':id',
    loadComponent: () =>
      import('./components/analysis-detail/analysis-detail.component')
        .then(m => m.AnalysisDetailComponent),
    title: 'Détail Analyse - Afrik Survey',
    data: {
      breadcrumb: 'Détail',
      description: 'Détails de l\'analyse'
    }
  },

  // ==========================================
  // ÉDITION (Permission UPDATE)
  // ==========================================
  {
    path: ':id/edit',
    loadComponent: () =>
      import('./components/analysis-edit/analysis-edit.component')
        .then(m => m.AnalysisEditComponent),
    canActivate: [RouteDebugGuard, PermissionGuard],
    title: 'Modifier Analyse - Afrik Survey',
    data: {
      breadcrumb: 'Modifier',
      description: 'Édition de l\'analyse',
      requiredPermissions: [
        {
          resource: 'survey_analysis',
          actions: ['update'],
          operator: 'OR'
        }
      ]
    }
  }
];
