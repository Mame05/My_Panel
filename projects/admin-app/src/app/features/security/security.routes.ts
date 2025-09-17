// ================================================================
// SECURITY ROUTES
// ================================================================
// Fichier: projects/admin-app/src/app/features/security/security.routes.ts

import { Routes } from '@angular/router';
import { AuthGuard } from '@admin/guards/auth.guard';

export const SECURITY_ROUTES: Routes = [
  {
    path: '',
    canActivate: [AuthGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./security-dashboard/security-dashboard.component')
          .then(m => m.SecurityDashboardComponent),
        title: 'Dashboard Sécurité',
        data: { requiredPermissions: ['security.dashboard.read'] }
      },
      {
        path: 'fraud-detection',
        loadComponent: () => import('./fraud-detection/fraud-detection.component')
          .then(m => m.FraudDetectionComponent),
        title: 'Détection de Fraude',
        data: { requiredPermissions: ['security.fraud.read'] }
      },
      {
        path: 'sessions',
        loadComponent: () => import('./sessions/sessions.component')
          .then(m => m.SessionsComponent),
        title: 'Sessions Actives',
        data: { requiredPermissions: ['security.sessions.read'] }
      },
      {
        path: 'events',
        loadComponent: () => import('./events/events.component')
          .then(m => m.EventsComponent),
        title: 'Événements de Sécurité',
        data: { requiredPermissions: ['security.events.read'] }
      },
      {
        path: 'rules',
        loadComponent: () => import('./rules/rules.component')
          .then(m => m.RulesComponent),
        title: 'Règles Anti-fraude',
        data: { requiredPermissions: ['security.rules.read'] }
      },
      {
        path: 'suspicious',
        loadComponent: () => import('./suspicious/suspicious.component')
          .then(m => m.SuspiciousComponent),
        title: 'Comptes Suspects',
        data: { requiredPermissions: ['security.suspicious.read'] }
      },
      {
        path: 'audit-logs',
        loadComponent: () => import('./audit-logs/audit-logs.component')
          .then(m => m.AuditLogsComponent),
        title: 'Logs d\'Audit',
        data: { requiredPermissions: ['security.audit.read'] }
      },
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      }
    ]
  }
];
