// ================================================================
// REWARDS ROUTES
// projects/admin-app/src/app/features/rewards/rewards.routes.ts
// ================================================================

import { Routes } from '@angular/router';
import { PermissionGuard } from '../../../../../shared-services/src/lib/auth/guards/permission.guard';

export const REWARDS_ROUTES: Routes = [
  // Redirection par défaut
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  },

  // ==========================================
  // DASHBOARD - Vue d'ensemble du système
  // ==========================================
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./components/dashboard/rewards-dashboard.component').then(m => m.RewardsDashboardComponent),
    canActivate: [PermissionGuard],
    title: 'Dashboard Récompenses - Afrik Survey',
    data: {
      breadcrumb: 'Dashboard',
      description: 'Vue d\'ensemble du système de récompenses',
      requiredPermissions: [
        {
          resource: 'rewards',
          actions: ['read'],
          operator: 'OR'
        }
      ]
    }
  },

  // ==========================================
  // BADGES - Gestion des badges
  // ==========================================
  {
    path: 'badges',
    loadComponent: () =>
      import('./components/badges-list/badges-list.component').then(m => m.BadgesListComponent),
    canActivate: [PermissionGuard],
    title: 'Gestion des Badges - Afrik Survey',
    data: {
      breadcrumb: 'Badges',
      description: 'Liste et gestion de tous les badges',
      requiredPermissions: [
        {
          resource: 'rewards',
          actions: ['read'],
          operator: 'OR'
        }
      ]
    }
  },

  // Créer un badge
  {
    path: 'badges/new',
    loadComponent: () =>
      import('./components/badge-form/badge-form.component').then(m => m.BadgeFormComponent),
    canActivate: [PermissionGuard],
    title: 'Créer un Badge - Afrik Survey',
    data: {
      breadcrumb: 'Créer',
      description: 'Créer un nouveau badge',
      requiredPermissions: [
        {
          resource: 'rewards',
          actions: ['create'],
          operator: 'OR'
        }
      ]
    }
  },

  // Éditer un badge
  {
    path: 'badges/:id/edit',
    loadComponent: () =>
      import('./components/badge-form/badge-form.component').then(m => m.BadgeFormComponent),
    canActivate: [PermissionGuard],
    title: 'Éditer Badge - Afrik Survey',
    data: {
      breadcrumb: 'Éditer',
      description: 'Modifier un badge existant',
      requiredPermissions: [
        {
          resource: 'rewards',
          actions: ['update'],
          operator: 'OR'
        }
      ]
    }
  },

  // ==========================================
  // XP CONFIGURATION
  // ==========================================
  {
    path: 'xp-config',
    loadComponent: () =>
      import('./components/xp-config/xp-config.component').then(m => m.XpConfigComponent),
    canActivate: [PermissionGuard],
    title: 'Configuration XP - Afrik Survey',
    data: {
      breadcrumb: 'Config XP',
      description: 'Configuration des valeurs XP du système',
      requiredPermissions: [
        {
          resource: 'rewards',
          actions: ['update'],
          operator: 'OR'
        }
      ]
    }
  },

  // ==========================================
  // UTILISATEURS & BADGES
  // ==========================================
  {
    path: 'users-badges',
    loadComponent: () =>
      import('./components/users-badges/users-badges.component').then(m => m.UsersBadgesComponent),
    canActivate: [PermissionGuard],
    title: 'Utilisateurs & Badges - Afrik Survey',
    data: {
      breadcrumb: 'Utilisateurs',
      description: 'Gestion des badges par utilisateur',
      requiredPermissions: [
        {
          resource: 'rewards',
          actions: ['read'],
          operator: 'OR'
        }
      ]
    }
  },

  // Déblocage manuel
  {
    path: 'badge-unlock',
    loadComponent: () =>
      import('./components/badge-unlock/badge-unlock.component').then(m => m.BadgeUnlockComponent),
    canActivate: [PermissionGuard],
    title: 'Déblocage Manuel - Afrik Survey',
    data: {
      breadcrumb: 'Déblocage',
      description: 'Attribuer manuellement un badge à un utilisateur',
      requiredPermissions: [
        {
          resource: 'rewards',
          actions: ['create'],
          operator: 'OR'
        }
      ]
    }
  },

  // ==========================================
  // LEADERBOARD
  // ==========================================
  {
    path: 'leaderboard',
    loadComponent: () =>
      import('./components/leaderboard/leaderboard.component').then(m => m.LeaderboardComponent),
    canActivate: [PermissionGuard],
    title: 'Classement - Afrik Survey',
    data: {
      breadcrumb: 'Leaderboard',
      description: 'Classement des utilisateurs par XP, niveau et badges',
      requiredPermissions: [
        {
          resource: 'rewards',
          actions: ['read'],
          operator: 'OR'
        }
      ]
    }
  },

  // ==========================================
  // TRANSACTIONS XP
  // ==========================================
  {
    path: 'xp-transactions',
    loadComponent: () =>
      import('./components/xp-transactions/xp-transactions.component').then(m => m.XpTransactionsComponent),
    canActivate: [PermissionGuard],
    title: 'Transactions XP - Afrik Survey',
    data: {
      breadcrumb: 'Transactions',
      description: 'Historique des transactions XP',
      requiredPermissions: [
        {
          resource: 'rewards',
          actions: ['read'],
          operator: 'OR'
        }
      ]
    }
  },

  // ==========================================
  // WILDCARD - 404
  // ==========================================
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];
