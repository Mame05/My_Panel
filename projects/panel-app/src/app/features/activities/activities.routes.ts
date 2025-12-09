// src/app/features/activities/activities.routes.ts
// ================================================================
// ROUTES MODULE ACTIVITY
// ================================================================

import { Routes } from '@angular/router';

export const ACTIVITIES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/activities-list/activities-list.component').then(
        (m) => m.ActivitiesListComponent
      ),
    title: 'Activités',
  },
  {
    path: ':id/quiz',
    loadComponent: () =>
      import('./pages/quiz-player/quiz-player.component').then(
        (m) => m.QuizPlayerComponent
      ),
    title: 'Quiz',
  },
  {
    path: ':id/vote',
    loadComponent: () =>
      import('./pages/vote-player/vote-player.component').then(
        (m) => m.VotePlayerComponent
      ),
    title: 'Vote',
  },
  {
    path: ':id/debate',
    loadComponent: () =>
      import('./pages/debate-player/debate-player.component').then(
        (m) => m.DebatePlayerComponent
      ),
    title: 'Débat',
  },
];
