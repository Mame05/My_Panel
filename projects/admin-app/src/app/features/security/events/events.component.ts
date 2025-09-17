// ================================================================
// EVENTS COMPONENT - SECURITY MODULE
// ================================================================
// Fichier: projects/admin-app/src/app/features/security/events/events.component.ts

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
import { MatBadgeModule } from '@angular/material/badge';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatExpansionModule } from '@angular/material/expansion';
import {SecurityService} from '@services/security/security.service';



interface SecurityEvent {
  id: number;
  user_id?: number;
  user?: any;
  event_type: string;
  severity: string;
  ip_address: string;
  description: string;
  metadata?: any;
  is_resolved: boolean;
  resolved_by?: number;
  resolver?: any;
  resolved_at?: string;
  created_at: string;
}

@Component({
  selector: 'app-events',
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
    MatBadgeModule,
    MatSnackBarModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatDialogModule,
    MatExpansionModule
  ],
  templateUrl: './events.component.html',
  styleUrls: ['./events.component.scss']
})
export class EventsComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private securityService = inject(SecurityService);
  private snackBar = inject(MatSnackBar);
  private fb = inject(FormBuilder);
  private dialog = inject(MatDialog);

  // État
  isLoading = signal(false);
  selectedEvent = signal<SecurityEvent | null>(null);

  // Données
  events = signal<SecurityEvent[]>([]);
  unresolvedCount = signal(0);

  // Pagination
  currentPage = signal(1);
  pageSize = signal(50);
  totalItems = signal(0);

  // Filtres
  filterForm!: FormGroup;

  // Colonnes du tableau
  displayedColumns = ['severity', 'event_type', 'user', 'ip_address', 'description', 'created_at', 'status', 'actions'];

  // Statistiques par sévérité
  severityStats = signal({
    critical: 0,
    high: 0,
    medium: 0,
    low: 0
  });

  ngOnInit(): void {
    this.initializeForm();
    this.loadEvents();
    this.loadStats();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForm(): void {
    this.filterForm = this.fb.group({
      severity: ['all'],
      resolved: ['all'],
      event_type: ['all'],
      search: [''],
      dateFrom: [null],
      dateTo: [null]
    });

    this.filterForm.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.currentPage.set(1);
        this.loadEvents();
      });
  }

  private loadEvents(): void {
    this.isLoading.set(true);

    const filters = this.filterForm.value;
    const params: any = {
      page: this.currentPage(),
      limit: this.pageSize()
    };

    if (filters.severity !== 'all') params.severity = filters.severity;
    if (filters.resolved !== 'all') {
      params.resolved = filters.resolved === 'resolved';
    }

    this.securityService.getSecurityEvents(
      params.page,
      params.limit,
      params
    )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.events.set(data.events || []);
          this.totalItems.set(data.pagination?.total || 0);
          this.updateUnresolvedCount();
        },
        error: (error) => {
          this.snackBar.open('Erreur lors du chargement des événements', 'OK', { duration: 3000 });
        },
        complete: () => this.isLoading.set(false)
      });
  }

  private loadStats(): void {
    // Simuler des stats pour l'instant
    // TODO: Créer un endpoint pour les stats
    this.severityStats.set({
      critical: 5,
      high: 12,
      medium: 28,
      low: 45
    });
  }

  private updateUnresolvedCount(): void {
    const unresolved = this.events().filter(e => !e.is_resolved).length;
    this.unresolvedCount.set(unresolved);
  }

  resolveEvent(event: SecurityEvent): void {
    const notes = prompt('Notes de résolution (optionnel):');

    this.securityService.resolveEvent(event.id, { notes })
      .subscribe({
        next: () => {
          this.snackBar.open('Événement résolu avec succès', 'OK', { duration: 2000 });
          this.loadEvents();
        },
        error: () => {
          this.snackBar.open('Erreur lors de la résolution', 'OK', { duration: 3000 });
        }
      });
  }

  viewDetails(event: SecurityEvent): void {
    this.selectedEvent.set(event);
  }

  onPageChange(event: PageEvent): void {
    this.currentPage.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadEvents();
  }

  getSeverityIcon(severity: string): string {
    const icons: Record<string, string> = {
      'critical': 'error',
      'high': 'warning',
      'medium': 'info',
      'low': 'help'
    };
    return icons[severity] || 'info';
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

  getEventTypeIcon(type: string): string {
    const icons: Record<string, string> = {
      'login_failed': 'lock',
      'suspicious_activity': 'warning',
      'account_locked': 'lock_person',
      'ip_blocked': 'block',
      'permission_denied': 'not_interested',
      'data_breach_attempt': 'security',
      'password_reset': 'password'
    };
    return icons[type] || 'event';
  }

  exportEvents(): void {
    // TODO: Implémenter l'export
    this.snackBar.open('Export en cours de développement', 'OK', { duration: 3000 });
  }

  clearFilters(): void {
    this.filterForm.reset({
      severity: 'all',
      resolved: 'all',
      event_type: 'all',
      search: '',
      dateFrom: null,
      dateTo: null
    });
  }
}
