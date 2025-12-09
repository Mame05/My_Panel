// ================================================================
// TENANT LIST COMPONENT - Liste des tenants avec filtres
// projects/admin-app/src/app/features/tenants/tenant-list/tenant-list.component.ts
// ================================================================

import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';

// Material Imports
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatDividerModule } from '@angular/material/divider';
import { MatRippleModule } from '@angular/material/core';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';

// Service
import {
  TenantAdminService,
  Tenant,
  TenantQueryParams,
  TenantGlobalStats
} from '@services/tenant/tenant-admin.service';

@Component({
  selector: 'admin-tenant-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatCardModule,
    MatBadgeModule,
    MatTooltipModule,
    MatDividerModule,
    MatRippleModule,
    MatProgressBarModule,
    MatSnackBarModule,
    MatDialogModule
  ],
  templateUrl: './tenant-list.component.html',
  styleUrls: ['./tenant-list.component.scss']
})
export class TenantListComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private searchSubject = new Subject<string>();

  // Injections
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);
  protected tenantService = inject(TenantAdminService);

  // State signals
  tenants = signal<Tenant[]>([]);
  stats = signal<TenantGlobalStats | null>(null);
  isLoading = signal(false);
  totalCount = signal(0);
  currentPage = signal(1);
  pageSize = signal(20);

  // Filtres
  searchTerm = '';
  filters = {
    status: '',
    type: ''
  };

  // Options de filtres
  statusOptions = [
    { value: '', label: 'Tous les statuts' },
    { value: 'active', label: 'Actif' },
    { value: 'inactive', label: 'Inactif' },
    { value: 'suspended', label: 'Suspendu' },
    { value: 'deleted', label: 'Supprimé' }
  ];

  typeOptions = [
    { value: '', label: 'Tous les types' },
    { value: 'master', label: 'Master' },
    { value: 'client', label: 'Client' },
    { value: 'partner', label: 'Partenaire' },
    { value: 'demo', label: 'Démo' }
  ];

  // Colonnes du tableau
  displayedColumns = ['tenant', 'type', 'status', 'panelists', 'modules', 'created', 'actions'];

  // Computed
  activeTenantsCount = computed(() => this.stats()?.active_tenants ?? 0);
  totalTenantsCount = computed(() => this.stats()?.total_tenants ?? 0);
  totalPanelistsCount = computed(() => this.stats()?.total_panelists ?? 0);

  ngOnInit(): void {
    this.loadData();
    this.loadStats();
    this.setupSearch();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private setupSearch(): void {
    this.searchSubject
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        this.currentPage.set(1);
        this.loadData();
      });
  }

  private loadData(): void {
    this.isLoading.set(true);

    const params: TenantQueryParams = {
      page: this.currentPage(),
      limit: this.pageSize()
    };

    if (this.searchTerm?.trim()) {
      params.search = this.searchTerm.trim();
    }
    if (this.filters.status) {
      params.status = this.filters.status;
    }
    if (this.filters.type) {
      params.type = this.filters.type;
    }

    this.tenantService.getAll(params)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.tenants.set(response.data);
          this.totalCount.set(response.meta.total);
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Erreur lors du chargement:', error);
          this.isLoading.set(false);
          this.showNotification('Erreur lors du chargement des tenants', 'error');
        }
      });
  }

  private loadStats(): void {
    this.tenantService.getGlobalStats()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (stats) => {
          this.stats.set(stats);
        },
        error: (error) => {
          console.error('Erreur lors du chargement des stats:', error);
        }
      });
  }

  // ================================================================
  // ACTIONS
  // ================================================================

  onSearchChange(term: string): void {
    this.searchTerm = term;
    this.searchSubject.next(term);
  }

  onFilterChange(): void {
    this.currentPage.set(1);
    this.loadData();
  }

  onPageChange(event: PageEvent): void {
    this.currentPage.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadData();
  }

  refreshData(): void {
    this.loadData();
    this.loadStats();
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.onSearchChange('');
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.filters = { status: '', type: '' };
    this.currentPage.set(1);
    this.loadData();
  }

  createTenant(): void {
    this.router.navigate(['/tenants/new']);
  }

  viewTenant(tenant: Tenant): void {
    this.router.navigate(['/tenants', tenant.id]);
  }

  editTenant(tenant: Tenant): void {
    this.router.navigate(['/tenants', tenant.id, 'edit']);
  }

  editTheme(tenant: Tenant): void {
    this.router.navigate(['/tenants', tenant.id, 'theme']);
  }

  editModules(tenant: Tenant): void {
    this.router.navigate(['/tenants', tenant.id, 'modules']);
  }

  editNavigation(tenant: Tenant): void {
    this.router.navigate(['/tenants', tenant.id, 'navigation']);
  }

  async duplicateTenant(tenant: Tenant): Promise<void> {
    const newCode = prompt(`Nouveau code pour la copie de "${tenant.name}":`, `${tenant.code}_copy`);
    if (!newCode) return;

    const newName = prompt('Nouveau nom:', `${tenant.name} (copie)`);
    if (!newName) return;

    this.tenantService.duplicate(tenant.id, newCode, newName)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (newTenant) => {
          this.showNotification(`Tenant "${newTenant.name}" créé avec succès`, 'success');
          this.loadData();
          this.loadStats();
        },
        error: (error) => {
          console.error('Erreur lors de la duplication:', error);
          this.showNotification(
            error.error?.message || 'Erreur lors de la duplication',
            'error'
          );
        }
      });
  }

  async deleteTenant(tenant: Tenant): Promise<void> {
    if (tenant.is_master) {
      this.showNotification('Impossible de supprimer le tenant master', 'error');
      return;
    }

    const confirmText = `Supprimer le tenant "${tenant.name}" ?\n\nCette action est réversible.`;
    if (!confirm(confirmText)) return;

    this.tenantService.delete(tenant.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.showNotification('Tenant supprimé avec succès', 'success');
          this.loadData();
          this.loadStats();
        },
        error: (error) => {
          console.error('Erreur lors de la suppression:', error);
          this.showNotification(
            error.error?.message || 'Erreur lors de la suppression',
            'error'
          );
        }
      });
  }

  async restoreTenant(tenant: Tenant): Promise<void> {
    if (!confirm(`Restaurer le tenant "${tenant.name}" ?`)) return;

    this.tenantService.restore(tenant.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.showNotification('Tenant restauré avec succès', 'success');
          this.loadData();
          this.loadStats();
        },
        error: (error) => {
          console.error('Erreur lors de la restauration:', error);
          this.showNotification(
            error.error?.message || 'Erreur lors de la restauration',
            'error'
          );
        }
      });
  }

  // ================================================================
  // HELPERS
  // ================================================================

  getStatusBadge(status: string) {
    return this.tenantService.getStatusBadge(status);
  }

  getTypeBadge(type: string) {
    return this.tenantService.getTypeBadge(type);
  }

  getTenantInitials(tenant: Tenant): string {
    return tenant.name
      .split(' ')
      .map(word => word[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  }

  getTenantGradient(tenant: Tenant): string {
    const colors = [
      ['#f97316', '#ea580c'],
      ['#3b82f6', '#2563eb'],
      ['#10b981', '#059669'],
      ['#8b5cf6', '#7c3aed'],
      ['#ec4899', '#be185d'],
      ['#06b6d4', '#0891b2']
    ];
    const index = tenant.id % colors.length;
    return `linear-gradient(135deg, ${colors[index][0]} 0%, ${colors[index][1]} 100%)`;
  }

  formatDate(dateString: string): string {
    try {
      return new Date(dateString).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'Date invalide';
    }
  }

  formatNumber(value: number): string {
    return this.tenantService.formatNumber(value);
  }

  getActiveFiltersCount(): number {
    let count = 0;
    if (this.searchTerm) count++;
    if (this.filters.status) count++;
    if (this.filters.type) count++;
    return count;
  }

  trackByTenantId(index: number, tenant: Tenant): number {
    return tenant?.id || index;
  }

  private showNotification(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 5000,
      panelClass: [`${type}-snackbar`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }
}
