// ================================================================
// ANALYSIS ROUTES - PANEL APP
// projects/panel-app/src/app/features/analysis/analysis.routes.ts
// ================================================================

import { Routes } from '@angular/router';

export const analysisRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./components/analysis-list/analysis-list.component')
      .then(m => m.AnalysisListComponent),
    title: 'Analyses - Afrik Survey'
  },
  {
    path: 'trending',
    loadComponent: () => import('./components/analysis-list/analysis-list.component')
      .then(m => m.AnalysisListComponent),
    data: { filter: 'trending' },
    title: 'Tendances - Analyses'
  },
  {
    path: 'popular',
    loadComponent: () => import('./components/analysis-list/analysis-list.component')
      .then(m => m.AnalysisListComponent),
    data: { filter: 'popular' },
    title: 'Populaires - Analyses'
  },
  {
    path: 'favorites',
    loadComponent: () => import('./components/analysis-list/analysis-list.component')
      .then(m => m.AnalysisListComponent),
    data: { filter: 'favorites' },
    title: 'Mes Favoris - Analyses'
  },
  {
    path: ':id',
    loadComponent: () => import('./components/analysis-detail/analysis-detail.component')
      .then(m => m.AnalysisDetailComponent),
    title: 'Détail Analyse - Afrik Survey'
  }
];
