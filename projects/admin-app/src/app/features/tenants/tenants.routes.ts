// ================================================================
// TENANTS ROUTES - Module Admin Tenants
// projects/admin-app/src/app/features/tenants/tenants.routes.ts
// ================================================================

import { Routes } from '@angular/router';

export const TENANTS_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'list',
    pathMatch: 'full'
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./tenant-dashboard/tenant-dashboard.component').then(m => m.TenantDashboardComponent),
    title: 'Dashboard Tenants - Afrik Survey',
    data: {
      breadcrumb: 'Dashboard',
      description: 'Vue d\'ensemble des tenants'
    }
  },
  {
    path: 'list',
    loadComponent: () =>
      import('./tenant-list/tenant-list.component').then(m => m.TenantListComponent),
    title: 'Liste des Tenants - Afrik Survey',
    data: {
      breadcrumb: 'Liste',
      description: 'Gestion des espaces clients'
    }
  },
  {
    path: 'new',
    loadComponent: () =>
      import('./tenant-form/tenant-form.component').then(m => m.TenantFormComponent),
    title: 'Créer un Tenant - Afrik Survey',
    data: {
      breadcrumb: 'Nouveau',
      description: 'Créer un nouvel espace client',
      mode: 'create'
    }
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./tenant-detail/tenant-detail.component').then(m => m.TenantDetailComponent),
    title: 'Détails Tenant - Afrik Survey',
    data: {
      breadcrumb: 'Détails',
      description: 'Détails et configuration du tenant'
    }
  },
  {
    path: ':id/edit',
    loadComponent: () =>
      import('./tenant-form/tenant-form.component').then(m => m.TenantFormComponent),
    title: 'Modifier Tenant - Afrik Survey',
    data: {
      breadcrumb: 'Modifier',
      description: 'Modifier l\'espace client',
      mode: 'edit'
    }
  },
  {
    path: ':id/theme',
    loadComponent: () =>
      import('./components/tenant-theme-editor/tenant-theme-editor.component').then(m => m.TenantThemeEditorComponent),
    title: 'Thème Tenant - Afrik Survey',
    data: {
      breadcrumb: 'Thème',
      description: 'Personnaliser le thème'
    }
  },
  {
    path: ':id/modules',
    loadComponent: () =>
      import('./components/tenant-modules-config/tenant-modules-config.component').then(m => m.TenantModulesConfigComponent),
    title: 'Modules Tenant - Afrik Survey',
    data: {
      breadcrumb: 'Modules',
      description: 'Configurer les modules'
    }
  },
  {
    path: ':id/navigation',
    loadComponent: () =>
      import('./components/tenant-navigation-config/tenant-navigation-config.component').then(m => m.TenantNavigationConfigComponent),
    title: 'Navigation Tenant - Afrik Survey',
    data: {
      breadcrumb: 'Navigation',
      description: 'Configurer le menu'
    }
  },
  {
    path: ':id/settings',
    loadComponent: () =>
      import('./components/tenant-settings-config/tenant-settings-config.component').then(m => m.TenantSettingsConfigComponent),
    title: 'Paramètres Tenant - Afrik Survey',
    data: {
      breadcrumb: 'Paramètres',
      description: 'Configuration des paramètres'
    }
  },
  {
    path: ':id/home-config',
    loadComponent: () =>
      import('./components/tenant-home-config/tenant-home-config.component').then(m => m.TenantHomeConfigComponent),
    title: 'Page d\'accueil Tenant - Afrik Survey',
    data: {
      breadcrumb: 'Page d\'accueil',
      description: 'Configuration de la page d\'accueil'
    }
  },
  {
    path: ':id/contents',
    loadComponent: () =>
      import('./components/tenant-contents-manager/tenant-contents-manager.component').then(m => m.TenantContentsManagerComponent),
    title: 'Contenus Tenant - Afrik Survey',
    data: {
      breadcrumb: 'Contenus',
      description: 'Gestion des contenus'
    }
  }
];
