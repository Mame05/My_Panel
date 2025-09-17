// ================================================================
// SECURITY DASHBOARD COMPONENT
// ================================================================
// Fichier: projects/admin-app/src/app/features/security/security-dashboard/security-dashboard.component.ts

import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, interval, takeUntil } from 'rxjs';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatBadgeModule } from '@angular/material/badge';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

// Services
import { SecurityService } from 'projects/shared-services/src/lib/security/security.service';

// Chart.js
import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);

@Component({
  selector: 'app-security-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatChipsModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatBadgeModule,
    MatSnackBarModule
  ],
  templateUrl: './security-dashboard.component.html',
  styleUrls: ['./security-dashboard.component.scss']
})
export class SecurityDashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private securityService = inject(SecurityService);
  private snackBar = inject(MatSnackBar);

  // Signals pour les données
  isLoading = signal(false);
  dashboardData = signal<any>(null);
  criticalAlerts = signal<number>(0);

  // Graphiques
  private threatChart: Chart | null = null;
  private activityChart: Chart | null = null;

  // Colonnes du tableau
  displayedColumns = ['severity', 'event_type', 'user', 'ip_address', 'created_at', 'actions'];

  ngOnInit(): void {
    this.loadDashboard();
    this.setupRealTimeUpdates();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.threatChart) this.threatChart.destroy();
    if (this.activityChart) this.activityChart.destroy();
  }

  loadDashboard(): void {
    this.isLoading.set(true);

    this.securityService.getDashboard()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.dashboardData.set(data);
          this.criticalAlerts.set(data.overview.critical_events);
          this.initCharts();
        },
        error: (error) => {
          this.snackBar.open('Erreur chargement dashboard', 'OK', { duration: 3000 });
        },
        complete: () => this.isLoading.set(false)
      });
  }

  private setupRealTimeUpdates(): void {
    // Actualisation toutes les 30 secondes
    interval(30000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.loadDashboard());
  }

  private initCharts(): void {
    const data = this.dashboardData();
    if (!data) return;

    // Graphique des menaces
    const threatCtx = document.getElementById('threatChart') as HTMLCanvasElement;
    if (threatCtx) {
      if (this.threatChart) this.threatChart.destroy();

      this.threatChart = new Chart(threatCtx, {
        type: 'doughnut',
        data: {
          labels: ['Critique', 'Élevé', 'Moyen', 'Faible'],
          datasets: [{
            data: [
              data.alerts.high_priority,
              data.alerts.medium_priority,
              data.alerts.low_priority,
              data.overview.total_events - (data.alerts.high_priority + data.alerts.medium_priority + data.alerts.low_priority)
            ],
            backgroundColor: ['#dc2626', '#f97316', '#fbbf24', '#10b981']
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false
        }
      });
    }

    // Graphique d'activité
    const activityCtx = document.getElementById('activityChart') as HTMLCanvasElement;
    if (activityCtx) {
      if (this.activityChart) this.activityChart.destroy();

      // Préparer les données pour les 7 derniers jours
      const labels = [];
      const values = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        labels.push(date.toLocaleDateString('fr-FR', { weekday: 'short' }));
        values.push(Math.floor(Math.random() * 50)); // Remplacer par vraies données
      }

      this.activityChart = new Chart(activityCtx, {
        type: 'line',
        data: {
          labels,
          datasets: [{
            label: 'Événements',
            data: values,
            borderColor: '#f97316',
            backgroundColor: 'rgba(249, 115, 22, 0.1)',
            tension: 0.4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false
        }
      });
    }
  }

  getSeverityColor(severity: string): string {
    const colors: Record<string, string> = {
      'critical': 'warn',
      'high': 'accent',
      'medium': 'primary',
      'low': ''
    };
    return colors[severity] || '';
  }

  resolveEvent(event: any): void {
    this.securityService.resolveEvent(event.id, { notes: 'Résolu depuis le dashboard' })
      .subscribe({
        next: () => {
          this.snackBar.open('Événement résolu', 'OK', { duration: 2000 });
          this.loadDashboard();
        }
      });
  }

  blockIP(ip: string): void {
    if (confirm(`Voulez-vous bloquer l'IP ${ip} ?`)) {
      this.securityService.blockIP(ip, 'Activité suspecte détectée')
        .subscribe({
          next: () => {
            this.snackBar.open('IP bloquée', 'OK', { duration: 2000 });
            this.loadDashboard();
          }
        });
    }
  }
}
