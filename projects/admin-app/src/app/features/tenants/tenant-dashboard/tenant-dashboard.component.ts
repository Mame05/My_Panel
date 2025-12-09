// ================================================================
// TENANT DASHBOARD COMPONENT - Vue d'ensemble des tenants
// projects/admin-app/src/app/features/tenants/tenant-dashboard/tenant-dashboard.component.ts
// ================================================================

import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Subject, takeUntil, forkJoin } from 'rxjs';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';

// Service
import { TenantAdminService, Tenant, TenantGlobalStats } from '@services/tenant/tenant-admin.service';

@Component({
  selector: 'admin-tenant-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatChipsModule,
    MatDividerModule
  ],
  template: `
    <div class="dashboard-container">

      <!-- Header -->
      <header class="dashboard-header">
        <div class="header-content">
          <div class="header-icon">
            <mat-icon>business</mat-icon>
          </div>
          <div class="header-text">
            <h1>Dashboard Tenants</h1>
            <p>Vue d'ensemble de tous les espaces clients</p>
          </div>
        </div>
        <div class="header-actions">
          <button mat-stroked-button (click)="refreshData()">
            <mat-icon>refresh</mat-icon>
            Actualiser
          </button>
          <button mat-raised-button color="primary" routerLink="/tenants/new">
            <mat-icon>add</mat-icon>
            Nouveau tenant
          </button>
        </div>
      </header>

      <!-- Loading -->
      @if (isLoading()) {
        <div class="loading-state">
          <mat-spinner diameter="48"></mat-spinner>
          <p>Chargement du dashboard...</p>
        </div>
      }

      @if (!isLoading()) {
        <!-- Stats Cards -->
        <section class="stats-section">
          <div class="stats-grid">
            <!-- Total Tenants -->
            <div class="stat-card">
              <div class="stat-icon blue">
                <mat-icon>business</mat-icon>
              </div>
              <div class="stat-content">
                <span class="stat-value">{{ stats()?.total_panelists || 0 }}</span>
                <span class="stat-label">Tenants</span>
              </div>
              <div class="stat-footer">
                <span class="trend positive" *ngIf="stats()?.active_tenants">
                  {{ stats()?.active_tenants }} actifs
                </span>
              </div>
            </div>

            <!-- Active -->
            <div class="stat-card">
              <div class="stat-icon green">
                <mat-icon>check_circle</mat-icon>
              </div>
              <div class="stat-content">
                <span class="stat-value">{{ stats()?.active_tenants || 0 }}</span>
                <span class="stat-label">Actifs</span>
              </div>
              <div class="stat-footer">
                <span class="percentage">{{ getActivePercentage() }}%</span>
              </div>
            </div>

            <!-- Total Panelists -->
            <div class="stat-card">
              <div class="stat-icon orange">
                <mat-icon>groups</mat-icon>
              </div>
              <div class="stat-content">
                <span class="stat-value">{{ formatNumber(stats()?.total_panelists || 0) }}</span>
                <span class="stat-label">Panélistes</span>
              </div>
              <div class="stat-footer">
                <span class="avg">~{{ getAvgPanelistsPerTenant() }} par tenant</span>
              </div>
            </div>

            <!-- Total Surveys -->
            <div class="stat-card">
              <div class="stat-icon purple">
                <mat-icon>poll</mat-icon>
              </div>
              <div class="stat-content">
                <span class="stat-value">{{ formatNumber(stats()?.total_surveys || 0) }}</span>
                <span class="stat-label">Sondages</span>
              </div>
            </div>
          </div>
        </section>

        <!-- Main Content -->
        <div class="dashboard-content">

          <!-- Recent Tenants -->
          <section class="tenants-section">
            <div class="section-header">
              <h2>
                <mat-icon>schedule</mat-icon>
                Tenants récents
              </h2>
              <button mat-stroked-button routerLink="/tenants/list">
                Voir tout
                <mat-icon>arrow_forward</mat-icon>
              </button>
            </div>

            <div class="tenants-grid">
              @for (tenant of recentTenants(); track tenant.id) {
                <div class="tenant-card" [routerLink]="['/tenants', tenant.id]">
                  <div class="tenant-avatar" [style.background]="getTenantGradient(tenant)">
                    {{ getTenantInitials(tenant.name) }}
                    @if (tenant.type === 'master') {
                      <span class="master-badge">M</span>
                    }
                  </div>
                  <div class="tenant-info">
                    <h3>{{ tenant.name }}</h3>
                    <span class="tenant-code">{{ tenant.code }}</span>
                  </div>
                  <div class="tenant-meta">
                    <span class="status-badge" [class]="tenant.status">
                      {{ tenant.status }}
                    </span>
                    <span class="type-badge">{{ tenant.type }}</span>
                  </div>
                  <div class="tenant-stats">
                    <div class="mini-stat">
                      <mat-icon>person</mat-icon>
                      <span>{{ formatNumber(tenant.max_panelists || 0) }}</span>
                    </div>
                  </div>
                </div>
              } @empty {
                <div class="empty-tenants">
                  <mat-icon>inbox</mat-icon>
                  <p>Aucun tenant créé</p>
                </div>
              }
            </div>
          </section>

          <!-- Quick Actions -->
          <aside class="quick-actions-section">
            <h2>
              <mat-icon>bolt</mat-icon>
              Actions rapides
            </h2>

            <div class="actions-list">
              <button mat-stroked-button class="action-item" routerLink="/tenants/new">
                <mat-icon>add_business</mat-icon>
                <span>Créer un tenant</span>
              </button>

              <button mat-stroked-button class="action-item" routerLink="/tenants/list">
                <mat-icon>list</mat-icon>
                <span>Liste des tenants</span>
              </button>

              <mat-divider></mat-divider>

              <div class="info-box">
                <mat-icon>info</mat-icon>
                <div>
                  <strong>Multi-tenant</strong>
                  <p>Chaque tenant dispose de son propre espace avec thème, modules et utilisateurs personnalisés.</p>
                </div>
              </div>
            </div>

            <!-- Distribution par type -->
            <div class="distribution-card">
              <h3>Distribution par type</h3>
              <div class="distribution-list">
                <div class="distribution-item">
                  <div class="dist-label">
                    <mat-icon>star</mat-icon>
                    <span>Master</span>
                  </div>
                  <span class="dist-value">{{ getTypeCount('master') }}</span>
                </div>
                <div class="distribution-item">
                  <div class="dist-label">
                    <mat-icon>business</mat-icon>
                    <span>Client</span>
                  </div>
                  <span class="dist-value">{{ getTypeCount('client') }}</span>
                </div>
                <div class="distribution-item">
                  <div class="dist-label">
                    <mat-icon>handshake</mat-icon>
                    <span>Partner</span>
                  </div>
                  <span class="dist-value">{{ getTypeCount('partner') }}</span>
                </div>
                <div class="distribution-item">
                  <div class="dist-label">
                    <mat-icon>science</mat-icon>
                    <span>Demo</span>
                  </div>
                  <span class="dist-value">{{ getTypeCount('demo') }}</span>
                </div>
              </div>
            </div>
          </aside>

        </div>
      }

    </div>
  `,
  styles: [`
    .dashboard-container {
      padding: 1.5rem;
      max-width: 1400px;
      margin: 0 auto;
    }

    // ===== HEADER =====
    .dashboard-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 1rem;
      margin-bottom: 1.5rem;
      padding: 1.5rem;
      background: var(--bg-white);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-light);
      box-shadow: var(--shadow-sm);

      .header-content {
        display: flex;
        align-items: center;
        gap: 1rem;
      }

      .header-icon {
        width: 56px;
        height: 56px;
        border-radius: var(--radius-xl);
        background: linear-gradient(135deg, #f97316, #ea580c);
        display: flex;
        align-items: center;
        justify-content: center;

        mat-icon {
          font-size: 28px;
          width: 28px;
          height: 28px;
          color: white;
        }
      }

      .header-text {
        h1 {
          font-size: 1.5rem;
          font-weight: 700;
          color: var(--text-primary);
          margin: 0;
        }

        p {
          font-size: 0.875rem;
          color: var(--text-secondary);
          margin: 0.25rem 0 0;
        }
      }

      .header-actions {
        display: flex;
        gap: 0.75rem;

        button {
          border-radius: var(--radius-lg);
        }
      }
    }

    // ===== LOADING =====
    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 400px;
      gap: 1rem;
      background: var(--bg-white);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-light);

      p {
        color: var(--text-secondary);
      }
    }

    // ===== STATS SECTION =====
    .stats-section {
      margin-bottom: 1.5rem;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 1rem;

      @media (max-width: 1024px) {
        grid-template-columns: repeat(2, 1fr);
      }

      @media (max-width: 640px) {
        grid-template-columns: 1fr;
      }
    }

    .stat-card {
      background: var(--bg-white);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-light);
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      transition: all 0.2s ease;

      &:hover {
        box-shadow: var(--shadow-md);
        transform: translateY(-2px);
      }

      .stat-icon {
        width: 48px;
        height: 48px;
        border-radius: var(--radius-lg);
        display: flex;
        align-items: center;
        justify-content: center;

        mat-icon {
          font-size: 24px;
          width: 24px;
          height: 24px;
          color: white;
        }

        &.blue { background: linear-gradient(135deg, #3b82f6, #2563eb); }
        &.green { background: linear-gradient(135deg, #10b981, #059669); }
        &.orange { background: linear-gradient(135deg, #f97316, #ea580c); }
        &.purple { background: linear-gradient(135deg, #8b5cf6, #7c3aed); }
      }

      .stat-content {
        .stat-value {
          display: block;
          font-size: 1.75rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .stat-label {
          font-size: 0.875rem;
          color: var(--text-secondary);
        }
      }

      .stat-footer {
        .trend, .percentage, .avg {
          font-size: 0.75rem;
          color: var(--text-light);
        }

        .positive {
          color: #10b981;
        }
      }
    }

    // ===== DASHBOARD CONTENT =====
    .dashboard-content {
      display: grid;
      grid-template-columns: 1fr 320px;
      gap: 1.5rem;
      align-items: start;

      @media (max-width: 1024px) {
        grid-template-columns: 1fr;
      }
    }

    // ===== TENANTS SECTION =====
    .tenants-section {
      background: var(--bg-white);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-light);
      padding: 1.5rem;

      .section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 1.25rem;

        h2 {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 1.125rem;
          font-weight: 600;
          color: var(--text-primary);
          margin: 0;

          mat-icon {
            color: var(--text-secondary);
          }
        }

        button {
          border-radius: var(--radius-lg);
        }
      }
    }

    .tenants-grid {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .tenant-card {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 1rem;
      background: var(--bg-gray-50);
      border-radius: var(--radius-lg);
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        background: var(--bg-white);
        box-shadow: var(--shadow-sm);
      }

      .tenant-avatar {
        width: 44px;
        height: 44px;
        border-radius: var(--radius-lg);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-weight: 600;
        font-size: 0.875rem;
        position: relative;

        .master-badge {
          position: absolute;
          top: -4px;
          right: -4px;
          width: 18px;
          height: 18px;
          background: #f59e0b;
          border-radius: 50%;
          font-size: 0.625rem;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid white;
        }
      }

      .tenant-info {
        flex: 1;

        h3 {
          font-size: 0.9375rem;
          font-weight: 600;
          color: var(--text-primary);
          margin: 0;
        }

        .tenant-code {
          font-size: 0.75rem;
          color: var(--text-light);
        }
      }

      .tenant-meta {
        display: flex;
        gap: 0.5rem;

        .status-badge, .type-badge {
          font-size: 0.6875rem;
          padding: 0.25rem 0.5rem;
          border-radius: var(--radius-sm);
          font-weight: 500;
          text-transform: uppercase;
        }

        .status-badge {
          &.active { background: rgba(16, 185, 129, 0.1); color: #10b981; }
          &.inactive { background: rgba(107, 114, 128, 0.1); color: #6b7280; }
          &.suspended { background: rgba(249, 115, 22, 0.1); color: #f97316; }
        }

        .type-badge {
          background: rgba(59, 130, 246, 0.1);
          color: #3b82f6;
        }
      }

      .tenant-stats {
        .mini-stat {
          display: flex;
          align-items: center;
          gap: 0.25rem;
          font-size: 0.8125rem;
          color: var(--text-secondary);

          mat-icon {
            font-size: 16px;
            width: 16px;
            height: 16px;
          }
        }
      }
    }

    .empty-tenants {
      text-align: center;
      padding: 2rem;
      color: var(--text-light);

      mat-icon {
        font-size: 48px;
        width: 48px;
        height: 48px;
        margin-bottom: 0.5rem;
      }
    }

    // ===== QUICK ACTIONS =====
    .quick-actions-section {
      background: var(--bg-white);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-light);
      padding: 1.5rem;

      h2 {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 1rem;
        font-weight: 600;
        color: var(--text-primary);
        margin: 0 0 1rem;

        mat-icon {
          color: #f97316;
        }
      }

      .actions-list {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }

      .action-item {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        justify-content: flex-start;
        border-radius: var(--radius-lg);
        width: 100%;
      }

      .info-box {
        display: flex;
        gap: 0.75rem;
        padding: 1rem;
        background: rgba(59, 130, 246, 0.1);
        border-radius: var(--radius-lg);
        margin-top: 0.5rem;

        mat-icon {
          color: #3b82f6;
          flex-shrink: 0;
        }

        strong {
          display: block;
          font-size: 0.875rem;
          color: var(--text-primary);
        }

        p {
          font-size: 0.75rem;
          color: var(--text-secondary);
          margin: 0.25rem 0 0;
        }
      }
    }

    .distribution-card {
      margin-top: 1.5rem;
      padding-top: 1.5rem;
      border-top: 1px solid var(--border-light);

      h3 {
        font-size: 0.875rem;
        font-weight: 600;
        color: var(--text-secondary);
        margin: 0 0 1rem;
      }

      .distribution-list {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }

      .distribution-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0.5rem 0.75rem;
        background: var(--bg-gray-50);
        border-radius: var(--radius-md);

        .dist-label {
          display: flex;
          align-items: center;
          gap: 0.5rem;

          mat-icon {
            font-size: 18px;
            width: 18px;
            height: 18px;
            color: var(--text-secondary);
          }

          span {
            font-size: 0.8125rem;
            color: var(--text-primary);
          }
        }

        .dist-value {
          font-weight: 600;
          color: var(--primary-500);
        }
      }
    }

    // ===== RESPONSIVE =====
    @media (max-width: 768px) {
      .dashboard-container {
        padding: 1rem;
      }

      .dashboard-header {
        flex-direction: column;
        align-items: flex-start;

        .header-actions {
          width: 100%;
          justify-content: flex-end;
        }
      }

      .tenant-card {
        flex-wrap: wrap;

        .tenant-meta {
          width: 100%;
          order: 3;
        }
      }
    }
  `]
})
export class TenantDashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private router = inject(Router);
  private tenantService = inject(TenantAdminService);

  // State
  isLoading = signal(true);
  stats = signal<TenantGlobalStats | null>(null);
  recentTenants = signal<Tenant[]>([]);
  allTenants = signal<Tenant[]>([]);

  ngOnInit(): void {
    this.loadData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadData(): void {
    this.isLoading.set(true);

    forkJoin({
      stats: this.tenantService.getGlobalStats(),
      tenants: this.tenantService.getAll({ page: 1, limit: 100 })
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ stats, tenants }) => {
          this.stats.set(stats);
          this.allTenants.set(tenants.data);
          // 5 derniers tenants
          this.recentTenants.set(
            [...tenants.data]
              .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
              .slice(0, 5)
          );
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        }
      });
  }

  refreshData(): void {
    this.loadData();
  }

  getActivePercentage(): number {
    const s = this.stats();
    if (!s || !s.top_tenants) return 0;
    return Math.round((s.active_tenants / s.total_tenants) * 100);
  }

  getAvgPanelistsPerTenant(): number {
    const s = this.stats();
    if (!s || !s.active_tenants) return 0;
    return Math.round(s.total_tenants / s.active_tenants);
  }

  getTypeCount(type: string): number {
    return this.allTenants().filter(t => t.type === type).length;
  }

  getTenantInitials(name: string): string {
    return name
      .split(' ')
      .map(w => w[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  }

  getTenantGradient(tenant: Tenant): string {
    const colors: Record<string, string> = {
      master: 'linear-gradient(135deg, #f59e0b, #d97706)',
      client: 'linear-gradient(135deg, #3b82f6, #2563eb)',
      partner: 'linear-gradient(135deg, #10b981, #059669)',
      demo: 'linear-gradient(135deg, #8b5cf6, #7c3aed)'
    };
    return colors[tenant.type] || colors['client'];
  }

  formatNumber(num: number): string {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toString();
  }
}
