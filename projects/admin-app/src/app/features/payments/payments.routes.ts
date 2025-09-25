// projects/admin-app/src/app/features/payments/payments.routes.ts
import { Routes } from '@angular/router';
import { PermissionGuard } from '../../../../../shared-services/src/lib/auth/guards/permission.guard';

export const PAYMENTS_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./components/payment-dashboard/payment-dashboard.component')
        .then(m => m.PaymentDashboardComponent),
    title: 'Dashboard Paiements - Afrik Survey',
    data: {
      breadcrumb: 'Dashboard',
      requiredPermissions: [{ resource: 'payments', actions: ['read'] }]
    },
    canActivate: [PermissionGuard]
  },
  {
    path: 'pending',
    loadComponent: () =>
      import('./components/payment-pending/payment-pending.component')
        .then(m => m.PaymentPendingComponent),
    title: 'Paiements en Attente - Afrik Survey',
    data: {
      breadcrumb: 'En Attente',
      requiredPermissions: [{ resource: 'payments', actions: ['read'] }]
    },
    canActivate: [PermissionGuard]
  },
  {
    path: 'all',
    loadComponent: () =>
      import('./components/payment-list/payment-list.component')
        .then(m => m.PaymentListComponent),
    title: 'Tous les Paiements - Afrik Survey',
    data: {
      breadcrumb: 'Tous les Paiements',
      requiredPermissions: [{ resource: 'payments', actions: ['read'] }]
    },
    canActivate: [PermissionGuard]
  },
  {
    path: 'bulk',
    loadComponent: () =>
      import('./components/payment-bulk/payment-bulk.component')
        .then(m => m.PaymentBulkComponent),
    title: 'Validation Groupée - Afrik Survey',
    data: {
      breadcrumb: 'Validation Groupée',
      requiredPermissions: [{ resource: 'payments', actions: ['update'] }]
    },
    canActivate: [PermissionGuard]
  },
  {
    path: 'check',
    loadComponent: () =>
      import('./components/payment-check-status/payment-check-status.component')
        .then(m => m.PaymentCheckStatusComponent),
    title: 'Vérification Statuts - Afrik Survey',
    data: {
      breadcrumb: 'Vérification Statuts',
      requiredPermissions: [{ resource: 'payments', actions: ['update'] }]
    },
    canActivate: [PermissionGuard]
  },
  {
    path: 'reports',
    loadComponent: () =>
      import('./components/payment-reports/payment-reports.component')
        .then(m => m.PaymentReportsComponent),
    title: 'Rapports Paiements - Afrik Survey',
    data: {
      breadcrumb: 'Rapports',
      requiredPermissions: [{ resource: 'payments', actions: ['read'] }]
    },
    canActivate: [PermissionGuard]
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./components/payment-detail/payment-detail.component')
        .then(m => m.PaymentDetailComponent),
    title: 'Détail Paiement - Afrik Survey',
    data: {
      breadcrumb: 'Détail',
      requiredPermissions: [{ resource: 'payments', actions: ['read'] }]
    },
    canActivate: [PermissionGuard]
  }
];
