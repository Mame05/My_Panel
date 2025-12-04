// users-list.component.ts - VERSION CORRIGÉE

import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { trigger, transition, style, animate } from '@angular/animations';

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
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatChipsModule } from '@angular/material/chips';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

// Services & Models
import {
  UsersService,
  type User,
  type UserQueryParams,
  type UserStats,
  UpdateUserStatusDto,
  UsersResponse
} from '@services/users';

@Component({
  selector: 'admin-users-panel-survey-list',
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
    MatCheckboxModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatButtonToggleModule,
    MatSnackBarModule
  ],
  templateUrl: './users-list.component.html',
  styleUrls: ['./users-list.component.scss'],
  animations: [
    trigger('slideUp', [
      transition(':enter', [
        style({ transform: 'translateY(100%)' }),
        animate('300ms ease-out', style({ transform: 'translateY(0%)' }))
      ])
    ])
  ]
})
export class UsersListComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  protected usersService = inject(UsersService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  // ════════════════════════════════════════════════════════════
  // SIGNALS
  // ════════════════════════════════════════════════════════════

  users = signal<User[]>([]);
  stats = signal<UserStats>({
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

  isLoading = signal(false);
  isExporting = signal(false);
  totalCount = signal(0);

  // ✅ CORRECTION : pageSize doit être dans pageSizeOptions
  currentPage = signal(1);
  pageSize = signal(10);  // ✅ Changé de 20 à 10

  // Vue
  viewMode: 'table' | 'grid' = 'table';

  // Filtres
  searchTerm = '';
  filters = {
    status: '',
    role: '',
    region: '',
    dateFrom: null as Date | null,
    dateTo: null as Date | null
  };

  // Colonnes
  availableColumns = [
    { key: 'select', label: 'Sélection', visible: true, required: false },
    { key: 'user', label: 'Utilisateur', visible: true, required: true },
    { key: 'status', label: 'Statut', visible: true, required: false },
    { key: 'level', label: 'Niveau', visible: true, required: false },
    { key: 'points', label: 'Points', visible: true, required: false },
    { key: 'country', label: 'Pays', visible: true, required: false },
    { key: 'lastLogin', label: 'Dernière connexion', visible: true, required: false },
    { key: 'actions', label: 'Actions', visible: true, required: true }
  ];

  // Selection
  selection = {
    selected: [] as User[],
    hasValue: () => this.selection.selected.length > 0,
    clear: () => this.selection.selected = []
  };

  private searchSubject = new Subject<string>();

  // ════════════════════════════════════════════════════════════
  // LIFECYCLE
  // ════════════════════════════════════════════════════════════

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

  // ════════════════════════════════════════════════════════════
  // CHARGEMENT DES DONNÉES
  // ════════════════════════════════════════════════════════════

  private loadData(): void {
    this.isLoading.set(true);

    const params: UserQueryParams = {
      page: this.currentPage(),
      limit: this.pageSize(),
      search: this.searchTerm || undefined,
      status: this.filters.status || undefined,
      role: this.filters.role || undefined,
      region: this.filters.region || undefined,
      sort: 'created_at',
      order: 'desc'
    };

    if (this.filters.dateFrom) {
      (params as any).dateFrom = this.filters.dateFrom.toISOString();
    }
    if (this.filters.dateTo) {
      (params as any).dateTo = this.filters.dateTo.toISOString();
    }

    console.log('📥 Loading users with params:', params);

    this.usersService.getAllUsers(params)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: UsersResponse) => {
          console.log('✅ Users loaded:', response);

          this.users.set(response.users || []);

          // ✅ CORRECTION : Utiliser le bon champ pour le total
          if (response.pagination) {
            this.totalCount.set(response.pagination.total_items || response.pagination.total || 0);
          } else {
            this.totalCount.set(response.users?.length || 0);
          }

          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('❌ Erreur chargement utilisateurs:', error);
          this.users.set([]);
          this.totalCount.set(0);
          this.isLoading.set(false);
          this.showNotification('Erreur lors du chargement', 'error');
        }
      });
  }

  private loadStats(): void {
    this.usersService.getUserStats()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (stats: UserStats) => {
          console.log('✅ Stats loaded:', stats);
          this.stats.set(stats);
        },
        error: (error) => {
          console.error('❌ Erreur chargement stats:', error);
        }
      });
  }

  // ════════════════════════════════════════════════════════════
  // PAGINATION - CORRIGÉE
  // ════════════════════════════════════════════════════════════

  onPageChange(event: PageEvent): void {
    console.log('📄 Page change:', event);

    // ✅ CORRECTION : Mat-paginator utilise pageIndex (0-based)
    // Notre API utilise page (1-based)
    this.currentPage.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);

    this.loadData();
  }

  // ════════════════════════════════════════════════════════════
  // FILTRES
  // ════════════════════════════════════════════════════════════

  onSearchChange(term: string): void {
    this.searchTerm = term;
    this.searchSubject.next(term);
  }

  onFilterChange(): void {
    this.currentPage.set(1);
    this.loadData();
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.onSearchChange('');
  }

  getActiveFiltersCount(): number {
    let count = 0;
    if (this.searchTerm) count++;
    if (this.filters.status) count++;
    if (this.filters.role) count++;
    if (this.filters.region) count++;
    if (this.filters.dateFrom || this.filters.dateTo) count++;
    return count;
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.filters = {
      status: '',
      role: '',
      region: '',
      dateFrom: null,
      dateTo: null
    };
    this.currentPage.set(1);
    this.loadData();
  }

  applyQuickFilter(type: string): void {
    this.resetFilters();

    switch (type) {
      case 'active':
        this.filters.status = 'active';
        break;
      case 'new':
        const lastWeek = new Date();
        lastWeek.setDate(lastWeek.getDate() - 7);
        this.filters.dateFrom = lastWeek;
        break;
      case 'suspended':
        this.filters.status = 'suspended';
        break;
    }
    this.onFilterChange();
  }

  // ════════════════════════════════════════════════════════════
  // 📤 EXPORT - NOUVEAU
  // ════════════════════════════════════════════════════════════

  exportUsers(format: 'xlsx' | 'csv' = 'xlsx'): void {
    this.isExporting.set(true);
    this.showNotification(`Export ${format.toUpperCase()} en cours...`, 'info');

    const params: UserQueryParams = {
      search: this.searchTerm || undefined,
      status: this.filters.status || undefined,
      role: this.filters.role || undefined,
      region: this.filters.region || undefined
    };

    this.usersService.exportUsers(params, format)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (blob: Blob) => {
          // Télécharger le fichier
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;

          const timestamp = new Date().toISOString().split('T')[0];
          const statusSuffix = this.filters.status || 'tous';
          link.download = `utilisateurs_${statusSuffix}_${timestamp}.${format}`;

          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);

          this.isExporting.set(false);
          this.showNotification(`Export ${format.toUpperCase()} réussi !`, 'success');
        },
        error: (error) => {
          console.error('❌ Erreur export:', error);
          this.isExporting.set(false);
          this.showNotification('Erreur lors de l\'export', 'error');
        }
      });
  }

  // ════════════════════════════════════════════════════════════
  // STATS HELPERS
  // ════════════════════════════════════════════════════════════

  getGrowthPercentage(): number {
    const stats = this.stats();
    if (!stats || stats.total_users === 0) return 0;
    return Math.round((stats.new_users_month / stats.total_users) * 100);
  }

  getActivePercentage(): number {
    const stats = this.stats();
    if (!stats || stats.total_users === 0) return 0;
    return (stats.active_users / stats.total_users) * 100;
  }

  getStatusCount(status: string): number {
    const stats = this.stats();
    const statusKey = status as keyof typeof stats.by_status;
    return stats.by_status[statusKey] || 0;
  }

  // ════════════════════════════════════════════════════════════
  // COLONNES
  // ════════════════════════════════════════════════════════════

  getVisibleColumns(): string[] {
    return this.availableColumns
      .filter(col => col.visible)
      .map(col => col.key);
  }

  isColumnVisible(columnKey: string): boolean {
    const column = this.availableColumns.find(col => col.key === columnKey);
    return column ? column.visible : false;
  }

  toggleColumnVisibility(columnKey: string): void {
    const column = this.availableColumns.find(col => col.key === columnKey);
    if (column && !column.required) {
      column.visible = !column.visible;
    }
  }

  // ════════════════════════════════════════════════════════════
  // SELECTION
  // ════════════════════════════════════════════════════════════

  isAllSelected(): boolean {
    const numSelected = this.selection.selected.length;
    const numRows = this.users().length;
    return numSelected === numRows && numRows > 0;
  }

  masterToggle(): void {
    if (this.isAllSelected()) {
      this.selection.clear();
    } else {
      this.selection.selected = [...this.users()];
    }
  }

  isSelected(user: User): boolean {
    return this.selection.selected.some(u => u.id === user.id);
  }

  toggleSelection(user: User): void {
    const index = this.selection.selected.findIndex(u => u.id === user.id);
    if (index >= 0) {
      this.selection.selected.splice(index, 1);
    } else {
      this.selection.selected.push(user);
    }
  }

  // ════════════════════════════════════════════════════════════
  // AFFICHAGE
  // ════════════════════════════════════════════════════════════

  getInitials(user: User): string {
    return this.usersService.getInitials(user);
  }

  getUserAvatarGradient(user: User): string {
    const gradients = [
      'linear-gradient(135deg, var(--primary-500) 0%, var(--primary-600) 100%)',
      'linear-gradient(135deg, var(--success-color) 0%, #059669 100%)',
      'linear-gradient(135deg, var(--info-color) 0%, #2563eb 100%)',
      'linear-gradient(135deg, var(--warning-color) 0%, #d97706 100%)',
      'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
      'linear-gradient(135deg, #ec4899 0%, #be185d 100%)',
      'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
      'linear-gradient(135deg, #84cc16 0%, #65a30d 100%)'
    ];
    return gradients[user.id % gradients.length];
  }

  getStatusLabel(status: string): string {
    return this.usersService.getStatusBadge(status).label;
  }

  getLevelGradient(level: number): string {
    if (level <= 10) return 'linear-gradient(135deg, var(--info-color) 0%, #2563eb 100%)';
    if (level <= 20) return 'linear-gradient(135deg, var(--success-color) 0%, #059669 100%)';
    if (level <= 30) return 'linear-gradient(135deg, var(--warning-color) 0%, #d97706 100%)';
    if (level <= 40) return 'linear-gradient(135deg, var(--primary-500) 0%, var(--primary-600) 100%)';
    return 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)';
  }

  getCountryFlag(countryName?: string): string {
    const flags: { [key: string]: string } = {
      'Sénégal': '🇸🇳',
      'Mali': '🇲🇱',
      'Burkina Faso': '🇧🇫',
      'Côte d\'Ivoire': '🇨🇮',
      'Niger': '🇳🇪',
      'Guinée': '🇬🇳',
      'Mauritanie': '🇲🇷',
      'Bénin': '🇧🇯',
      'Togo': '🇹🇬',
      'Gabon': '🇬🇦',
      'Cameroun': '🇨🇲'
    };
    return flags[countryName || ''] || '🌍';
  }

  getActivityStatus(lastLogin?: string): string {
    if (!lastLogin) return 'offline';
    const now = new Date();
    const login = new Date(lastLogin);
    const diffHours = (now.getTime() - login.getTime()) / (1000 * 60 * 60);
    if (diffHours <= 1) return 'online';
    if (diffHours <= 24) return 'recent';
    return 'offline';
  }

  refreshData(): void {
    this.loadData();
    this.loadStats();
  }

  // ════════════════════════════════════════════════════════════
  // ACTIONS UTILISATEUR
  // ════════════════════════════════════════════════════════════

  viewUser(user: User): void {
    this.router.navigate(['/users', user.id]);
  }

  editUser(user: User): void {
    this.router.navigate(['/users', user.id, 'edit']);
  }

  toggleUserStatus(user: User): void {
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    const statusDto: UpdateUserStatusDto = { status: newStatus };

    this.usersService.updateUserStatus(user.id, statusDto)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadData();
          this.showNotification(`Statut modifié vers "${newStatus}"`, 'success');
        },
        error: (error) => {
          console.error('Erreur:', error);
          this.showNotification('Erreur lors du changement de statut', 'error');
        }
      });
  }

  deleteUser(user: User): void {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer ${this.usersService.getFullName(user)} ?`)) {
      return;
    }

    this.usersService.deleteUser(user.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadData();
          this.showNotification('Utilisateur supprimé', 'success');
        },
        error: (error) => {
          console.error('Erreur:', error);
          this.showNotification('Erreur lors de la suppression', 'error');
        }
      });
  }

  sendMessage(user: User): void {
    console.log('Envoyer message à:', user);
    this.showNotification('Fonctionnalité à implémenter', 'info');
  }

  addNewUser(): void {
    this.router.navigate(['/users/new']);
  }

  // ════════════════════════════════════════════════════════════
  // BULK ACTIONS
  // ════════════════════════════════════════════════════════════

  bulkSendMessage(): void {
    if (this.selection.selected.length === 0) return;
    console.log('Message à', this.selection.selected.length, 'utilisateurs');
    this.showNotification('Fonctionnalité à implémenter', 'info');
  }

  bulkUpdateStatus(status: string): void {
    if (this.selection.selected.length === 0) return;

    const userIds = this.selection.selected.map(u => u.id);

    this.usersService.bulkUpdateStatus(userIds, status)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadData();
          this.selection.clear();
          this.showNotification(`${userIds.length} utilisateurs mis à jour`, 'success');
        },
        error: (error) => {
          console.error('Erreur:', error);
          this.showNotification('Erreur lors de la mise à jour', 'error');
        }
      });
  }

  bulkExport(): void {
    if (this.selection.selected.length === 0) return;
    console.log('Export', this.selection.selected.length, 'utilisateurs');
    this.showNotification('Fonctionnalité à implémenter', 'info');
  }

  bulkDelete(): void {
    if (this.selection.selected.length === 0) return;

    if (!confirm(`Supprimer ${this.selection.selected.length} utilisateurs ?`)) {
      return;
    }

    const userIds = this.selection.selected.map(u => u.id);

    this.usersService.bulkDelete(userIds)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadData();
          this.selection.clear();
          this.showNotification(`${userIds.length} utilisateurs supprimés`, 'success');
        },
        error: (error) => {
          console.error('Erreur:', error);
          this.showNotification('Erreur lors de la suppression', 'error');
        }
      });
  }

  // ════════════════════════════════════════════════════════════
  // UTILITAIRES
  // ════════════════════════════════════════════════════════════

  trackByUserId(index: number, user: User): number {
    return user.id;
  }

  trackByColumnKey(index: number, column: any): string {
    return column.key;
  }

  private showNotification(
    message: string,
    type: 'success' | 'error' | 'info' | 'warning' = 'info'
  ): void {
    this.snackBar.open(message, 'Fermer', {
      duration: type === 'error' ? 5000 : 3000,
      panelClass: [`snackbar-${type}`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }
}
