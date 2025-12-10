// ================================================================
//  ROUTES - CONFIGURATION
// ================================================================
// Fichier: projects/admin-app/src/app/features/reference-data/reference-data.routes.ts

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

  // Ajouter pays
  {
    path: 'countries/create',
    loadComponent: () => import('./countries/countrie-create/countrie-create')
       .then(m => m.CountrieCreate ),
    data: {
      title: 'Ajouter un pays',
      //permissions: ['users.read']
    }
  },

   // Détails countrie
  {
    path: 'countries/:id',
    loadComponent: () => import('./countries/countrie-detail/countrie-detail')
       .then(m => m.CountrieDetail ),
    data: {
      title: 'Détail d\'un pays',
      //permissions: ['users.read']
    }
  },


  // Modifier un pays
  {
    path: 'countries/:id/edit',
    loadComponent: () => import('./countries/countrie-edit/countrie-edit')
       .then(m => m.CountrieEdit ),
    data: {
      title: 'Modifier un pays',
      //permissions: ['users.read']
    }
  },

   // Nouvelle région
  {
    path: 'countries/:id/regions/create',
    loadComponent: () => import('./countries/regions/region-create/region-create')
       .then(m => m.RegionCreate ),
    data: {
      title: 'Ajouter une région',
      //permissions: ['users.read']
    }
  },

  // Modifier une région
  {
    path: 'countries/:id/regions/:regionId/edit',
    loadComponent: () => import('./countries/regions/region-edit/region-edit')
       .then(m => m.RegionEdit ),
    data: {
      title: 'Modifier une région',
      //permissions: ['users.read']
    }
  },

   // Nouvelle ville
  {
    path: 'countries/:id/regions/:regionId/cities/create',
    loadComponent: () => import('./countries/cities/city-create/city-create')
       .then(m => m.CityCreate ),
    data: {
      title: 'Ajouter une ville',
      //permissions: ['users.read']
    }
  },

   // Modifier une ville
  {
    path: 'countries/:id/regions/:regionId/cities/:cityId/edit',
    loadComponent: () => import('./countries/cities/city-edit/city-edit')
       .then(m => m.CityEdit ),
    data: {
      title: 'Modifier une ville',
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

   // Nouvelle profession
  {
    path: 'professions/create',
    loadComponent: () => import('./professions/profession-create/profession-create')
       .then(m => m.ProfessionCreate ),
    data: {
      title: 'Ajouter une profession',
      //permissions: ['users.read']
    }
  },

  // Modifier profession
  {
    path: 'professions/:id/edit',
    loadComponent: () => import('./professions/profession-edit/profession-edit')
       .then(m => m.ProfessionEdit ),
    data: {
      title: 'Modifier une profession',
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

   // Ajouter un niveau d\'éducation
  {
    path: 'education-levels/create',
    loadComponent: () => import('./education-levels/education-level-create/education-level-create')
       .then(m => m.EducationLevelCreate ),
    data: {
      title: 'Ajouter un niveau d\'éducation',
      //permissions: ['users.read']
    }
  },

   // Modifier un niveau d\'éducation
  {
    path: 'education-levels/:id/edit',
    loadComponent: () => import('./education-levels/education-level-edit/education-level-edit')
       .then(m => m.EducationLevelEdit ),
    data: {
      title: 'Modifier un niveau d\'éducation',
      //permissions: ['users.read']
    }
  },

  /* ================================================================
 CONFIGURATION SMS
 ================================================================ */
  // Configuration des providers SMS
  {
    path: 'sms',
    loadComponent: () => import('./sms-settings/sms-settings.component')
      .then(m => m.SmsSettingsComponent),
    data: {
      title: 'Configuration SMS',
      //permissions: ['settings.manage']
    }
  },

]
