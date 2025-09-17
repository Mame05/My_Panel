// ================================================================
// USERS ROUTES - CONFIGURATION
// ================================================================
// Fichier: projects/admin-app/src/app/features/users/users.routes.ts

import { Routes } from '@angular/router';

export const USERS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./users-list/users-list.component').then(c => c.UsersListComponent),
    data: {
      title: 'Gestion des Utilisateurs',
      permissions: ['users.read']
    }
  },

  // users.routes.ts
  {
    path: 'dashboard',
    loadComponent: () => import('./users-dashboard/users-dashboard.component')
      .then(m => m.UsersDashboardComponent),
    title: 'Dashboard Utilisateurs'
  },

  // users.routes.ts
  {
    path: 'roles',
    loadComponent: () => import('./roles-management/roles-management.component')
      .then(m => m.RolesManagementComponent),
    title: 'Rôles & Permissions'
  },

  {
    path: 'import-export',
    loadComponent: () => import('./users-import-export/users-import-export.component')
      .then(m => m.UsersImportExportComponent),
    title: 'Import / Export'
  },

  {
    path: 'new',
    loadComponent: () => import('./user-edit/user-edit.component')
      .then(m => m.UserEditComponent),
    title: 'Nouvel utilisateur'
  },



  {
    path: ':id',
    loadComponent: () => import('./user-detail/user-detail.component')
      .then(m => m.UserDetailComponent),
    title: 'Détails utilisateur'
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./user-edit/user-edit.component')
      .then(m => m.UserEditComponent),
    title: 'Modifier utilisateur'
  }

];
