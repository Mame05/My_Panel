// panel/surveys/surveys.routes.ts
import { Routes } from '@angular/router';
import { AuthGuard } from '@admin/guards/auth.guard';

export const surveysRoutes: Routes = [
  {
    path: '',
    canActivate: [AuthGuard],
    children: [
      // Liste des sondages
      {
        path: '',
        loadComponent: () => import('./panel-survey-list/panel-survey-list.component')
          .then(m => m.PanelSurveyListComponent),
        title: 'Sondages disponibles'
      },

      // ✅ ROUTES SPÉCIFIQUES EN PREMIER
      {
        path: ':id/take',
        loadComponent: () => import('./panel-survey-runner/panel-survey-runner.component')
          .then(m => m.PanelSurveyRunnerComponent),
        title: 'Répondre au sondage'
      },

      // ✅ ROUTE GÉNÉRIQUE EN DERNIER
      {
        path: ':id',
        loadComponent: () => import('./panel-survey-detail/panel-survey-detail.component')
          .then(m => m.PanelSurveyDetailComponent),
        title: 'Détails du sondage'
      }
    ]
  }
];
