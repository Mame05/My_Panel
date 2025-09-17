// ================================================================
// SESSIONS COMPONENT - SECURITY MODULE
// ================================================================
// Fichier: projects/admin-app/src/app/features/security/sessions/sessions.component.ts

import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, interval, takeUntil } from 'rxjs';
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
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import {SecurityService} from '@services/security/security.service';



@Component({
  selector: 'app-sessions',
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
    MatSlideToggleModule
  ],
  templateUrl: './sessions.component.html',
  styleUrls: ['./sessions.component.scss']
})
export class SessionsComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private securityService = inject(SecurityService);
  private snackBar = inject(MatSnackBar);
  private fb = inject(FormBuilder);

  // État
  isLoading = signal(false);
  showOnlySuspicious = signal(false);
  autoRefresh = signal(true);

  // Données
  sessions = signal<any[]>([]);
  stats = signal({
    total_active: 0,
    suspicious: 0
  });

  // Pagination
  currentPage = signal(1);
  pageSize = signal(50);
  totalItems = signal(0);

  // Filtres
  filterForm!: FormGroup;

  // Colonnes du tableau
  displayedColumns = ['status', 'user', 'device', 'location', 'activity', 'risk', 'actions'];

  ngOnInit(): void {
    this.initializeForm();
    this.loadSessions();
    this.setupAutoRefresh();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForm(): void {
    this.filterForm = this.fb.group({
      search: [''],
      deviceType: ['all'],
      riskLevel: ['all']
    });

    this.filterForm.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.loadSessions());
  }

  private setupAutoRefresh(): void {
    interval(30000) // Actualiser toutes les 30 secondes
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        if (this.autoRefresh()) {
          this.loadSessions(false); // Sans loader
        }
      });
  }

  loadSessions(showLoader = true): void {
    if (showLoader) this.isLoading.set(true);

    this.securityService.getActiveSessions(
      this.currentPage(),
      this.pageSize(),
      this.showOnlySuspicious() || undefined
    )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.sessions.set(data.sessions || []);
          this.stats.set(data.stats || { total_active: 0, suspicious: 0 });
          this.totalItems.set(data.pagination?.total || 0);
        },
        error: (error) => {
          this.snackBar.open('Erreur lors du chargement des sessions', 'OK', { duration: 3000 });
        },
        complete: () => this.isLoading.set(false)
      });
  }

  terminateSession(session: any): void {
    if (confirm(`Voulez-vous terminer la session de ${session.user?.email || 'cet utilisateur'} ?`)) {
      this.securityService.terminateSession(session.id)
        .subscribe({
          next: () => {
            this.snackBar.open('Session terminée avec succès', 'OK', { duration: 2000 });
            this.loadSessions();
          },
          error: () => {
            this.snackBar.open('Erreur lors de la terminaison de la session', 'OK', { duration: 3000 });
          }
        });
    }
  }

  terminateAllSuspicious(): void {
    if (confirm('Voulez-vous terminer toutes les sessions suspectes ?')) {
      // TODO: Implémenter l'API backend
      this.snackBar.open('Fonctionnalité en cours de développement', 'OK', { duration: 3000 });
    }
  }

  toggleSuspiciousOnly(): void {
    this.showOnlySuspicious.update(v => !v);
    this.currentPage.set(1);
    this.loadSessions();
  }

  toggleAutoRefresh(): void {
    this.autoRefresh.update(v => !v);
    if (this.autoRefresh()) {
      this.snackBar.open('Actualisation automatique activée', 'OK', { duration: 2000 });
    }
  }

  onPageChange(event: PageEvent): void {
    this.currentPage.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadSessions();
  }

  getDeviceIcon(deviceType: string): string {
    const icons: Record<string, string> = {
      'mobile': 'smartphone',
      'desktop': 'computer',
      'tablet': 'tablet',
      'unknown': 'device_unknown'
    };
    return icons[deviceType] || 'device_unknown';
  }

  getRiskLevel(session: any): string {
    if (session.is_suspicious) return 'high';
    if (session.risk_score > 0.7) return 'high';
    if (session.risk_score > 0.4) return 'medium';
    return 'low';
  }

  getRiskColor(level: string): string {
    const colors: Record<string, string> = {
      'high': 'warn',
      'medium': 'accent',
      'low': ''
    };
    return colors[level] || '';
  }

  getTimeAgo(date: string): string {
    const now = new Date();
    const past = new Date(date);
    const diffMs = now.getTime() - past.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffMins < 1440) return `Il y a ${Math.floor(diffMins / 60)}h`;
    return `Il y a ${Math.floor(diffMins / 1440)}j`;
  }
}
