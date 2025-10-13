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
    path: 'countries',
    loadComponent: () => import('./countries/countrie-list/countrie-list')
       .then(m => m.CountrieList ),
    data: {
      title: 'Gestion des pays',
      //permissions: ['users.read']
    }
  },

  /* GESTION PROFESSIONS  */
     // Liste des professions
  {
    path: 'professions',
    loadComponent: () => import('./professions/profession-list/profession-list')
       .then(m => m.ProfessionList ),
    data: {
      title: 'Gestion des professions',
      //permissions: ['users.read']
    }
  },

  /* GESTION NIVEAUX EDUCATION  */
     // Liste des niveaux d\'éducation
  {
    path: 'education-levels',
    loadComponent: () => import('./education-levels/education-level-list/education-level-list')
       .then(m => m.EducationLevelList ),
    data: {
      title: 'Gestion des  niveaux d\'éducation',
      //permissions: ['users.read']
    }
  },
 
  // Détails niveaux d\'éducation
  {
    path: 'education-levels/:id',
    loadComponent: () => import('./education-levels/education-level-detail/education-level-detail')
       .then(m => m.EducationLevelDetail ),
    data: {
      title: 'Détails du Niveau d\'Éducation',
      //permissions: ['users.read']
    }
  },
     
]