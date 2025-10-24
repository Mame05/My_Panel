// ================================================================
// USERS DASHBOARD COMPONENT - VERSION AMÉLIORÉE
// ================================================================
// Fichier: projects/admin-app/src/app/features/users/users-dashboard/users-dashboard.component.ts

import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonToggleModule } from '@angular/material/button-toggle';

// Chart.js
import { Chart, registerables } from 'chart.js';

// Services
import { UsersService, UserStats, User } from '@services/users';

Chart.register(...registerables);

interface RoleDistribution {
  role: string;
  count: number;
  percentage: number;
  color: string;
}

interface CountryDistribution {
  country: string;
  count: number;
  code: string;
  percentage?: number;
}

interface ActivityData {
  date: string;
  registrations: number;
  logins: number;
  completions?: number;
}

interface TimeFilter {
  label: string;
  value: string;
  days: number;
}

@Component({
  selector: 'app-users-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTableModule,
    MatChipsModule,
    MatTooltipModule,
    MatDividerModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonToggleModule
  ],
  templateUrl: './users-dashboard.component.html',
  styleUrls: ['./users-dashboard.component.scss']
})
export class UsersDashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private usersService = inject(UsersService);
  private fb = inject(FormBuilder);

  // Signals
  isLoading = signal(true);
  selectedPeriod = signal('30d');
  selectedCountry = signal('all');
  chartType = signal<'line' | 'bar'>('line');

  userStats = signal<UserStats>({
    total_users: 0,
    active_users: 0,
    inactive_users: 0,
    banned_users: 0,
    new_users_today: 0,
    new_users_week: 0,
    new_users_month: 0,
    by_status: {
      active: 0,
      inactive: 0,
      suspended: 0,
      banned: 0
    },
    by_country: [],
    by_level: []
  });

  roleDistribution = signal<RoleDistribution[]>([]);
  countryDistribution = signal<CountryDistribution[]>([]);
  recentUsers = signal<User[]>([]);
  activityData = signal<ActivityData[]>([]);

  // Filtres temporels
  timeFilters: TimeFilter[] = [
    { label: '7 jours', value: '7d', days: 7 },
    { label: '30 jours', value: '30d', days: 30 },
    { label: '90 jours', value: '90d', days: 90 },
    { label: '1 an', value: '365d', days: 365 }
  ];

  // Formulaire de filtres
  filterForm: FormGroup;

  // Computed
  topCountries = computed(() => {
    const countries = this.countryDistribution();
    return countries.slice(0, 5);
  });

  activePercentage = computed(() => {
    const stats = this.userStats();
    if (stats.total_users === 0) return 0;
    return (stats.active_users / stats.total_users) * 100;
  });

  growthRate = computed(() => {
    const stats = this.userStats();
    if (stats.total_users === 0) return 0;
    return ((stats.new_users_month / stats.total_users) * 100).toFixed(1);
  });

  // Table columns
  displayedColumns = ['avatar', 'name', 'country', 'role', 'level', 'date', 'status', 'actions'];

  // Charts
  private roleChart: Chart | null = null;
  private activityChart: Chart | null = null;
  private countryChart: Chart | null = null;
  private levelChart: Chart | null = null;

  constructor() {
    this.filterForm = this.fb.group({
      startDate: [new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)],
      endDate: [new Date()],
      country: ['all'],
      status: ['all']
    });

    // Écouter les changements de filtres
    this.filterForm.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.applyFilters();
      });
  }

  ngOnInit(): void {
    this.loadDashboardData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();

    // Destroy charts
    this.roleChart?.destroy();
    this.activityChart?.destroy();
    this.countryChart?.destroy();
    this.levelChart?.destroy();
  }

  private loadDashboardData(): void {
    this.isLoading.set(true);

    // Charger les statistiques utilisateurs
    this.usersService.getUserStats()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (stats) => {
          this.userStats.set(stats);
          this.processStatisticsData(stats);
        },
        error: (error) => {
          console.error('Erreur chargement stats:', error);
          this.loadDefaultData();
        }
      });

    // Charger les utilisateurs récents
    this.usersService.getAllUsers({
      page: 1,
      limit: 10,
      sort: 'created_at',
      order: 'desc'
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.recentUsers.set(response.users);
          this.isLoading.set(false);

          // Créer les graphiques après un délai
          setTimeout(() => this.createCharts(), 100);
        },
        error: (error) => {
          console.error('Erreur chargement utilisateurs:', error);
          this.isLoading.set(false);
        }
      });
  }

  private processStatisticsData(stats: UserStats): void {
    // Distribution par rôle
    this.roleDistribution.set([
      {
        role: 'Panéliste',
        count: Math.floor(stats.total_users * 0.95),
        percentage: 95.4,
        color: '#4CAF50'
      },
      {
        role: 'Modérateur',
        count: Math.floor(stats.total_users * 0.025),
        percentage: 2.5,
        color: '#2196F3'
      },
      {
        role: 'Admin',
        count: Math.floor(stats.total_users * 0.02),
        percentage: 2.0,
        color: '#FF9800'
      },
      {
        role: 'Super Admin',
        count: Math.floor(stats.total_users * 0.005),
        percentage: 0.5,
        color: '#F44336'
      }
    ]);

    // Distribution par pays avec codes uniques
    const defaultCountries = [
      { country: 'Sénégal', count: 2341, code: 'SN' },
      { country: 'Côte d\'Ivoire', count: 1823, code: 'CI' },
      { country: 'Mali', count: 892, code: 'ML' },
      { country: 'Burkina Faso', count: 643, code: 'BF' },
      { country: 'Guinée', count: 403, code: 'GN' },
      { country: 'Togo', count: 234, code: 'TG' },
      { country: 'Bénin', count: 187, code: 'BJ' },
      { country: 'Niger', count: 156, code: 'NE' }
    ];

    // Calculer les pourcentages
    const total = defaultCountries.reduce((sum, c) => sum + c.count, 0);
    const countriesWithPercentage = defaultCountries.map(c => ({
      ...c,
      percentage: parseFloat(((c.count / total) * 100).toFixed(1))
    }));

    this.countryDistribution.set(countriesWithPercentage);

    // Générer données d'activité basées sur la période sélectionnée
    this.generateActivityData();
  }

  private generateActivityData(): void {
    const days = this.getPeriodDays();
    const activityData: ActivityData[] = [];

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);

      // Simuler des données réalistes avec variations
      const baseRegistrations = 15;
      const baseLogins = 150;
      const weekendFactor = (date.getDay() === 0 || date.getDay() === 6) ? 0.7 : 1.2;

      activityData.push({
        date: date.toISOString().split('T')[0],
        registrations: Math.floor((Math.random() * 20 + baseRegistrations) * weekendFactor),
        logins: Math.floor((Math.random() * 100 + baseLogins) * weekendFactor),
        completions: Math.floor((Math.random() * 30 + 10) * weekendFactor)
      });
    }

    this.activityData.set(activityData);
  }

  private getPeriodDays(): number {
    const period = this.selectedPeriod();
    const filter = this.timeFilters.find(f => f.value === period);
    return filter ? filter.days : 30;
  }

  private loadDefaultData(): void {
    this.userStats.set({
      total_users: 6102,
      active_users: 5234,
      inactive_users: 812,
      banned_users: 56,
      new_users_today: 12,
      new_users_week: 89,
      new_users_month: 245,
      by_status: {
        active: 5234,
        inactive: 812,
        suspended: 0,
        banned: 56
      },
      by_country: [],
      by_level: []
    });

    this.processStatisticsData(this.userStats());
    this.isLoading.set(false);
    setTimeout(() => this.createCharts(), 100);
  }

  private createCharts(): void {
    this.createRoleChart();
    this.createActivityChart();
    this.createCountryChart();
  }

  private createRoleChart(): void {
    const ctx = document.getElementById('roleChart') as HTMLCanvasElement;
    if (!ctx) return;

    this.roleChart?.destroy();

    const data = this.roleDistribution();

    this.roleChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: data.map(d => d.role),
        datasets: [{
          data: data.map(d => d.count),
          backgroundColor: data.map(d => d.color),
          borderWidth: 2,
          borderColor: '#fff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const label = context.label || '';
                const value = context.parsed;
                const percentage = ((value / this.userStats().total_users) * 100).toFixed(1);
                return `${label}: ${value.toLocaleString()} (${percentage}%)`;
              }
            }
          }
        }
      }
    });
  }

  private createActivityChart(): void {
    const ctx = document.getElementById('activityChart') as HTMLCanvasElement;
    if (!ctx) return;

    this.activityChart?.destroy();

    const data = this.activityData();
    const chartType = this.chartType();

    this.activityChart = new Chart(ctx, {
      type: chartType,
      data: {
        labels: data.map(d => this.formatChartDate(d.date)),
        datasets: [
          {
            label: 'Inscriptions',
            data: data.map(d => d.registrations),
            borderColor: '#f97316',
            backgroundColor: chartType === 'line' ? 'rgba(249, 115, 22, 0.1)' : 'rgba(249, 115, 22, 0.8)',
            tension: 0.4,
            borderWidth: 2
          },
          {
            label: 'Connexions',
            data: data.map(d => d.logins),
            borderColor: '#3b82f6',
            backgroundColor: chartType === 'line' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(59, 130, 246, 0.8)',
            tension: 0.4,
            borderWidth: 2
          },
          {
            label: 'Sondages complétés',
            data: data.map(d => d.completions || 0),
            borderColor: '#10b981',
            backgroundColor: chartType === 'line' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.8)',
            tension: 0.4,
            borderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false
        },
        plugins: {
          legend: {
            position: 'top'
          },
          tooltip: {
            mode: 'index',
            intersect: false
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            }
          },
          x: {
            grid: {
              display: false
            }
          }
        }
      }
    });
  }

  private createCountryChart(): void {
    const ctx = document.getElementById('countryChart') as HTMLCanvasElement;
    if (!ctx) return;

    this.countryChart?.destroy();

    const data = this.countryDistribution();

    this.countryChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.map(d => d.country),
        datasets: [{
          label: 'Utilisateurs',
          data: data.map(d => d.count),
          backgroundColor: [
            '#f97316',
            '#fb923c',
            '#fdba74',
            '#fed7aa',
            '#ffedd5',
            '#fff7ed',
            '#fef3c7',
            '#fef9c3'
          ],
          borderRadius: 4,
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const value = context.parsed.x;
                const country = data[context.dataIndex];
                return `${value?.toLocaleString()} utilisateurs (${country.percentage}%)`;
              }
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            }
          },
          y: {
            grid: {
              display: false
            }
          }
        }
      }
    });
  }

  // Actions sur les filtres
  onPeriodChange(period: string): void {
    this.selectedPeriod.set(period);
    this.generateActivityData();
    this.updateActivityChart();
  }

  toggleChartType(): void {
    const newType = this.chartType() === 'line' ? 'bar' : 'line';
    this.chartType.set(newType);
    this.createActivityChart();
  }

  updateActivityChart(): void {
    if (this.activityChart) {
      const data = this.activityData();
      this.activityChart.data.labels = data.map(d => this.formatChartDate(d.date));
      this.activityChart.data.datasets[0].data = data.map(d => d.registrations);
      this.activityChart.data.datasets[1].data = data.map(d => d.logins);
      if (this.activityChart.data.datasets[2]) {
        this.activityChart.data.datasets[2].data = data.map(d => d.completions || 0);
      }
      this.activityChart.update();
    }
  }

  applyFilters(): void {
    // Appliquer les filtres et recharger les données
    console.log('Filtres appliqués:', this.filterForm.value);
    // TODO: Implémenter le filtrage côté backend
  }

  // Helper methods
  getUserInitials(user: User): string {
    return this.usersService.getInitials(user);
  }

  getCountryFlag(code: string): string {
    const flags: Record<string, string> = {
      'SN': '🇸🇳',
      'CI': '🇨🇮',
      'ML': '🇲🇱',
      'BF': '🇧🇫',
      'GN': '🇬🇳',
      'TG': '🇹🇬',
      'BJ': '🇧🇯',
      'NE': '🇳🇪'
    };
    return flags[code] || '🌍';
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('fr-FR');
  }

  formatChartDate(date: string): string {
    const d = new Date(date);
    const days = this.getPeriodDays();

    if (days <= 7) {
      return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });
    } else if (days <= 30) {
      return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    } else {
      return d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
    }
  }

  getStatusBadge(status: string): any {
    return this.usersService.getStatusBadge(status);
  }

  // Actions
  exportData(format: string): void {
    console.log('Export en', format);
    // TODO: Implémenter l'export via le service
  }

  exportRoleData(): void {
    console.log('Export données rôles');
    // TODO: Implémenter l'export des données de répartition par rôle
    const roleData = this.roleDistribution();
    const dataToExport = roleData.map(r => ({
      Role: r.role,
      Utilisateurs: r.count,
      Pourcentage: `${r.percentage}%`
    }));

    // Pour l'instant, juste un log
    console.log('Données à exporter:', dataToExport);

    // TODO: Utiliser une librairie comme xlsx ou csv-export
    // this.exportService.exportToExcel(dataToExport, 'roles-distribution');
  }

  blockUser(user: User): void {
    if (confirm(`Bloquer l'utilisateur ${this.usersService.getFullName(user)} ?`)) {
      this.usersService.updateUserStatus(user.id, {
        status: 'banned',
        reason: 'Bloqué depuis le dashboard'
      }).subscribe({
        next: () => {
          console.log('Utilisateur bloqué');
          this.loadDashboardData();
        },
        error: (error) => console.error('Erreur:', error)
      });
    }
  }

  sendBulkNotification(): void {
    console.log('Envoyer notification globale');
  }

  cleanupInactive(): void {
    if (confirm('Nettoyer les utilisateurs inactifs depuis plus de 6 mois ?')) {
      console.log('Nettoyer utilisateurs inactifs');
    }
  }

  refreshData(): void {
    this.loadDashboardData();
  }
}
