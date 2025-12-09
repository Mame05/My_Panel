// src/app/features/news/news.routes.ts

import { Routes } from '@angular/router';

export const NEWS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/news-list/news-list.component').then(m => m.NewsListComponent),
    title: 'Actualités'
  },
  {
    path: ':slug',
    loadComponent: () =>
      import('./pages/news-detail/news-detail.component').then(m => m.NewsDetailComponent),
    title: 'Article'
  }
];
