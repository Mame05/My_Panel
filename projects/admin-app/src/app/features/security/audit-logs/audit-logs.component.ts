// ================================================================
// AUDIT LOGS COMPONENT - SECURITY MODULE
// ================================================================
// Fichier: projects/admin-app/src/app/features/security/audit-logs/audit-logs.component.ts

import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatExpansionModule } from '@angular/material/expansion';
import {SecurityService} from '@services/security/security.service';


interface AuditLog {
  id: number;
  user_id: number;
  user?: any;
  action: string;
  resource: string;
  resource_id?: number;
  details?: any;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

@Component({
  selector: 'app-audit-logs',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatSnackBarModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatExpansionModule
  ],
  templateUrl: './audit-logs.component.html',
  styleUrls: ['./audit-logs.component.scss']
})
export class AuditLogsComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private securityService = inject(SecurityService);
  private snackBar = inject(MatSnackBar);
  private fb = inject(FormBuilder);

  // État
  isLoading = signal(false);
  selectedLog = signal<AuditLog | null>(null);

  // Données
  logs = signal<AuditLog[]>([]);

  // Pagination
  currentPage = signal(1);
  pageSize = signal(50);
  totalItems = signal(0);

  // Filtres
  filterForm!: FormGroup;

  // Colonnes du tableau
  displayedColumns = ['action', 'user', 'resource', 'details', 'ip_address', 'timestamp'];

  // Actions disponibles
  availableActions = [
    'login', 'logout', 'create', 'update', 'delete',
    'export', 'approve', 'reject', 'terminate_session',
    'block_ip', 'create_role', 'update_role', 'delete_role'
  ];

  // Ressources disponibles
  availableResources = [
    'user', 'survey', 'payment', 'role', 'permission',
    'session', 'security_event', 'fraud_rule'
  ];

  ngOnInit(): void {
    this.initializeForm();
    this.loadAuditLogs();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForm(): void {
    this.filterForm = this.fb.group({
      action: ['all'],
      resource: ['all'],
      userId: [null],
      search: [''],
      dateFrom: [null],
      dateTo: [null]
    });

    this.filterForm.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.currentPage.set(1);
        this.loadAuditLogs();
      });
  }

  loadAuditLogs(): void {
    this.isLoading.set(true);

    const filters = this.filterForm.value;
    const params: any = {};

    if (filters.action !== 'all') params.action = filters.action;
    if (filters.resource !== 'all') params.resource = filters.resource;
    if (filters.userId) params.userId = filters.userId;

    this.securityService.getAuditLogs(
      this.currentPage(),
      this.pageSize(),
      params
    )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.logs.set(data.logs || []);
          this.totalItems.set(data.pagination?.total || 0);
        },
        error: (error) => {
          this.snackBar.open('Erreur lors du chargement des logs', 'OK', { duration: 3000 });
        },
        complete: () => this.isLoading.set(false)
      });
  }

  viewDetails(log: AuditLog): void {
    this.selectedLog.set(log);
  }

  onPageChange(event: PageEvent): void {
    this.currentPage.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadAuditLogs();
  }

  clearFilters(): void {
    this.filterForm.reset({
      action: 'all',
      resource: 'all',
      userId: null,
      search: '',
      dateFrom: null,
      dateTo: null
    });
  }

  exportLogs(): void {
    this.snackBar.open('Export des logs en cours...', 'OK', { duration: 2000 });
    // TODO: Implémenter l'export
  }

  getActionIcon(action: string): string {
    const icons: Record<string, string> = {
      'login': 'login',
      'logout': 'logout',
      'create': 'add',
      'update': 'edit',
      'delete': 'delete',
      'export': 'download',
      'approve': 'check_circle',
      'reject': 'cancel',
      'terminate_session': 'logout',
      'block_ip': 'block',
      'create_role': 'add_moderator',
      'update_role': 'edit',
      'delete_role': 'person_remove'
    };
    return icons[action] || 'history';
  }

  getActionColor(action: string): string {
    if (['delete', 'block_ip', 'terminate_session'].includes(action)) return 'warn';
    if (['create', 'approve'].includes(action)) return 'primary';
    if (['update', 'export'].includes(action)) return 'accent';
    return '';
  }

  getResourceIcon(resource: string): string {
    const icons: Record<string, string> = {
      'user': 'person',
      'survey': 'poll',
      'payment': 'payment',
      'role': 'admin_panel_settings',
      'permission': 'key',
      'session': 'devices',
      'security_event': 'security',
      'fraud_rule': 'rule'
    };
    return icons[resource] || 'folder';
  }

  formatDetails(details: any): string {
    if (!details) return '-';
    if (typeof details === 'string') return details;

    // Extraire les informations clés
    const keys = Object.keys(details).slice(0, 2);
    const preview = keys.map(k => `${k}: ${details[k]}`).join(', ');

    return keys.length > 2 ? `${preview}...` : preview;
  }
}
