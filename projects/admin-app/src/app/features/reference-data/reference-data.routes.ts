// ================================================================
// USERS ROUTES - CONFIGURATION
// ================================================================
// Fichier: projects/admin-app/src/app/features/users/users.routes.ts

import { Routes } from '@angular/router';

export const ReferenceData_ROUTES: Routes = [
    // Dasboard de configuration
  {
    path: '',
    loadComponent: () => import('./dashboard/dashboard')
      .then(m => m.Dashboard),
    title: 'Dashboard Configuration'
  },

  /* GESTION COUNTRIES  */
     // Liste countries
  {
    path: 'countrie',
    loadComponent: () => import('./countries/countrie-list/countrie-list')
       .then(m => m.CountrieList ),
    data: {
      title: 'Gestion des pays',
      //permissions: ['users.read']
    }
  },
     
]