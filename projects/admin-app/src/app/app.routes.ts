import { Routes } from '@angular/router';

// Guards locaux (vos guards corrigés)
import { AuthGuard } from './guards/auth.guard';

// Guards shared (versions corrigées)
import { AdminGuard } from '../../../shared-services/src/lib/auth/guards/admin.guard';
import { PermissionGuard } from '../../../shared-services/src/lib/auth/guards/permission.guard';
import { RouteDebugGuard } from '../../../shared-services/src/lib/auth/guards/route-debug.guard';


export const routes: Routes = [

  // ==========================================
  // ROUTE DE BASE - REDIRECTION INTELLIGENTE
  // ==========================================
  {
    path: '',
    redirectTo: '/dashboard',
    pathMatch: 'full'
  },

  // ==========================================
  // ROUTES PUBLIQUES (sans authentification)
  // ==========================================
  {
    path: 'login',
    loadComponent: () =>
      import('./auth/login/admin-login.component').then(m => m.AdminLoginComponent),
    title: 'Connexion Admin - Afrik Survey',
    data: { hideLayout: true }
  },


  // ==========================================
  // DASHBOARD - ACCÈS ADMIN SIMPLE
  // ==========================================
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [RouteDebugGuard, AuthGuard, AdminGuard],
    title: 'Dashboard Admin - Afrik Survey',
    data: {
      breadcrumb: 'Dashboard',
      description: 'Vue d\'ensemble de la plateforme'
    }
  },


  // ==========================================
  // MODULE USERS - AVEC PERMISSIONS DÉTAILLÉES
  // ==========================================
  {
    path: 'users',
    loadChildren: () =>
      import('./features/users/users.routes').then(m => m.USERS_ROUTES),
    canActivate: [RouteDebugGuard, AuthGuard, AdminGuard, PermissionGuard],
    data: {
      breadcrumb: 'Utilisateurs',
      description: 'Gestion des 6,102 utilisateurs',
      requiredPermissions: [
        {
          resource: 'user',
          actions: ['read'],
          operator: 'OR'
        }
      ]
    }
  },

  // ==========================================
  // MODULE CONFIGURATION
  // ==========================================
  {
    path: 'reference-data',
    loadChildren: () =>
      import('./features/reference-data/reference-data.routes').then(m => m.ReferenceData_ROUTES),
    canActivate: [RouteDebugGuard, AuthGuard, AdminGuard, PermissionGuard],
    data: {
      breadcrumb: 'Configuation',
      //description: 'Gestion des 6,102 utilisateurs',
      requiredPermissions: [
        {
          resource: 'reference-data',
          actions: ['read'],
          operator: 'OR'
        }
      ]
    }
  },

  // ==========================================
  // MODULE NEWS
  // ==========================================
  {
    path: 'news',
    loadChildren: () =>
      import('./features/news/new.routes').then(m => m.NEW_ROUTES),
    canActivate: [RouteDebugGuard, AuthGuard, AdminGuard, PermissionGuard],
    data: {
      breadcrumb: 'News',
      requiredPermissions: [
        {
          resource: 'news',
          actions: ['read'],
          operator: 'OR'
        }
      ]
    }
  },

  // ==========================================
  // MODULE SURVEYS - PERMISSIONS FLEXIBLES
  // ==========================================
  {
    path: 'surveys',
    loadChildren: () =>
      import('./features/surveys/surveys.routes').then(m => m.SURVEYS_ROUTES),
    canActivate: [RouteDebugGuard, AuthGuard, AdminGuard, PermissionGuard],
    data: {
      breadcrumb: 'Sondages',
      description: 'Gestion des sondages et enquêtes',
      requiredPermissions: [
        {
          resource: 'survey',
          actions: ['read'],
          operator: 'OR'
        }
      ]
    }
  },

  {
    path: 'social',
    loadChildren: () =>
      import('./features/social/social.routes').then(m => m.SOCIAL_ROUTES),
    canActivate: [RouteDebugGuard, AuthGuard, AdminGuard, PermissionGuard],
    data: {
      breadcrumb: 'Social',
      description: 'Gestion interaction socials',
      requiredPermissions: [
        {
          resource: 'social',
          actions: ['read'],
          operator: 'OR'
        }
      ]
    }
  },

  {
    path: 'security',
    loadChildren: () => import('./features/security/security.routes')
      .then(m => m.SECURITY_ROUTES),
    canActivate: [RouteDebugGuard, AuthGuard, AdminGuard, PermissionGuard],
    data: {
      breadcrumb: 'Security',
      description: 'Gestion interaction security',
      requiredPermissions: [
        {
          resource: 'security',
          actions: ['read'],
          operator: 'OR'
        }
      ]
    }
  },

  // Ajoutez cette route dans votre app.routes.ts
  {
    path: 'payments',
    loadChildren: () =>
      import('./features/payments/payments.routes').then(m => m.PAYMENTS_ROUTES),
    canActivate: [RouteDebugGuard, AuthGuard, AdminGuard, PermissionGuard],
    data: {
      breadcrumb: 'Paiements',
      description: 'Gestion des paiements et transactions',
      requiredPermissions: [
        {
          resource: 'payments',
          actions: ['read'],
          operator: 'OR'
        }
      ]
    }
  },


  // Dans votre app.routes.ts, ajoutez :

  {
    path: 'survey-analysis',
    loadChildren: () =>
      import('./features/survey-analysis/survey-analysis.routes').then(m => m.SURVEY_ANALYSIS_ROUTES),
    canActivate: [RouteDebugGuard, AuthGuard, AdminGuard, PermissionGuard],
    data: {
      breadcrumb: 'Analyses IA',
      description: 'Analyses de sondages générées par ChatGPT',
      requiredPermissions: [
        {
          resource: 'survey_analysis',
          actions: ['read'],
          operator: 'OR'
        }
      ]
    }
  },


  {
    path: 'rewards',
    loadChildren: () =>
      import('./features/rewards/rewards.routes').then(m => m.REWARDS_ROUTES),
    canActivate: [RouteDebugGuard, AuthGuard, AdminGuard, PermissionGuard],
    data: {
      breadcrumb: 'Récompenses',
      description: 'Gestion des badges, XP et système de récompenses',
      requiredPermissions: [
        {
          resource: 'rewards',
          actions: ['read'],
          operator: 'OR'
        }
      ]
    }
  },

  {
    path: 'tenants',
    loadChildren: () =>
      import('./features/tenants/tenants.routes').then(m => m.TENANTS_ROUTES),
    canActivate: [RouteDebugGuard, AuthGuard, AdminGuard, PermissionGuard],
    data: {
      breadcrumb: 'Tenants',
      requiredPermissions: [{ resource: 'tenant', actions: ['read'] }]
    }
  }


];
