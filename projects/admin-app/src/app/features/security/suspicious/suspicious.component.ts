// ================================================================
// SUSPICIOUS ACCOUNTS COMPONENT - SECURITY MODULE
// ================================================================
// Fichier: projects/admin-app/src/app/features/security/suspicious/suspicious.component.ts

import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';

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
import { MatDialogModule } from '@angular/material/dialog';
import { MatMenuModule } from '@angular/material/menu';
import {SecurityService} from '@services/security/security.service';
import {UsersService} from '@services/users';
import {MatCheckbox} from '@angular/material/checkbox';



interface SuspiciousAccount {
  id: number;
  email: string;
  firstname: string;
  lastname: string;
  fraud_score: number;
  failed_login_attempts: number;
  account_locked_until?: string;
  created_at: string;
  last_login_at?: string;
  status: string;
}

@Component({
  selector: 'app-suspicious',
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
    MatDialogModule,
    MatMenuModule,
    MatCheckbox
  ],
  templateUrl: './suspicious.component.html',
  styleUrls: ['./suspicious.component.scss']
})
export class SuspiciousComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private securityService = inject(SecurityService);
  private usersService = inject(UsersService);
  private snackBar = inject(MatSnackBar);
  private fb = inject(FormBuilder);
  private router = inject(Router);

  // État
  isLoading = signal(false);
  selectedAccounts = signal<Set<number>>(new Set());

  // Données
  accounts = signal<SuspiciousAccount[]>([]);

  // Pagination
  currentPage = signal(1);
  pageSize = signal(20);
  totalItems = signal(0);

  // Filtres
  filterForm!: FormGroup;

  // Colonnes du tableau
  displayedColumns = ['select', 'user', 'risk', 'status', 'activity', 'actions'];

  // Statistiques
  stats = signal({
    high_risk: 0,
    locked: 0,
    failed_attempts: 0
  });

  ngOnInit(): void {
    this.initializeForm();
    this.loadSuspiciousAccounts();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForm(): void {
    this.filterForm = this.fb.group({
      search: [''],
      fraudScoreMin: [0.5],
      showLocked: [true],
      sortBy: ['fraud_score']
    });

    this.filterForm.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.currentPage.set(1);
        this.loadSuspiciousAccounts();
      });
  }

  private loadSuspiciousAccounts(): void {
    this.isLoading.set(true);

    this.securityService.getSuspiciousAccounts(this.currentPage(), this.pageSize())
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.accounts.set(data.accounts || []);
          this.totalItems.set(data.pagination?.total || 0);
          this.updateStats();
        },
        error: (error) => {
          this.snackBar.open('Erreur lors du chargement', 'OK', { duration: 3000 });
        },
        complete: () => this.isLoading.set(false)
      });
  }

  private updateStats(): void {
    const accounts = this.accounts();
    this.stats.set({
      high_risk: accounts.filter(a => a.fraud_score > 0.8).length,
      locked: accounts.filter(a => a.account_locked_until).length,
      failed_attempts: accounts.reduce((sum, a) => sum + a.failed_login_attempts, 0)
    });
  }

  toggleAccountSelection(account: SuspiciousAccount): void {
    const selected = new Set(this.selectedAccounts());
    if (selected.has(account.id)) {
      selected.delete(account.id);
    } else {
      selected.add(account.id);
    }
    this.selectedAccounts.set(selected);
  }

  isAccountSelected(account: SuspiciousAccount): boolean {
    return this.selectedAccounts().has(account.id);
  }

  toggleAllSelection(): void {
    const selected = this.selectedAccounts();
    if (selected.size === this.accounts().length) {
      this.selectedAccounts.set(new Set());
    } else {
      const allIds = this.accounts().map(a => a.id);
      this.selectedAccounts.set(new Set(allIds));
    }
  }

  lockAccount(account: SuspiciousAccount): void {
    const duration = prompt('Durée du blocage (en heures):', '24');
    if (duration) {
      const hours = parseInt(duration, 10);
      const until = new Date();
      until.setHours(until.getHours() + hours);

      // TODO: Appeler l'API pour bloquer
      this.snackBar.open(`Compte bloqué pour ${hours} heures`, 'OK', { duration: 3000 });
      this.loadSuspiciousAccounts();
    }
  }

  unlockAccount(account: SuspiciousAccount): void {
    // TODO: Appeler l'API pour débloquer
    this.snackBar.open('Compte débloqué', 'OK', { duration: 2000 });
    this.loadSuspiciousAccounts();
  }

  resetPassword(account: SuspiciousAccount): void {
    if (confirm(`Réinitialiser le mot de passe de ${account.email} ?`)) {
      // TODO: Appeler l'API
      this.snackBar.open('Email de réinitialisation envoyé', 'OK', { duration: 3000 });
    }
  }

  viewDetails(account: SuspiciousAccount): void {
    this.router.navigate(['/users', account.id]);
  }

  bulkAction(action: string): void {
    const selectedIds = Array.from(this.selectedAccounts());
    if (selectedIds.length === 0) {
      this.snackBar.open('Aucun compte sélectionné', 'OK', { duration: 2000 });
      return;
    }

    switch(action) {
      case 'lock':
        this.bulkLock(selectedIds);
        break;
      case 'unlock':
        this.bulkUnlock(selectedIds);
        break;
      case 'reset-fraud-score':
        this.bulkResetFraudScore(selectedIds);
        break;
    }
  }

  private bulkLock(ids: number[]): void {
    // TODO: Implémenter
    this.snackBar.open(`${ids.length} comptes bloqués`, 'OK', { duration: 3000 });
    this.selectedAccounts.set(new Set());
    this.loadSuspiciousAccounts();
  }

  private bulkUnlock(ids: number[]): void {
    // TODO: Implémenter
    this.snackBar.open(`${ids.length} comptes débloqués`, 'OK', { duration: 3000 });
    this.selectedAccounts.set(new Set());
    this.loadSuspiciousAccounts();
  }

  private bulkResetFraudScore(ids: number[]): void {
    // TODO: Implémenter
    this.snackBar.open('Scores de fraude réinitialisés', 'OK', { duration: 3000 });
    this.selectedAccounts.set(new Set());
    this.loadSuspiciousAccounts();
  }

  onPageChange(event: PageEvent): void {
    this.currentPage.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadSuspiciousAccounts();
  }

  getFraudScoreColor(score: number): string {
    if (score > 0.8) return 'warn';
    if (score > 0.6) return 'accent';
    return 'primary';
  }

  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      'active': '',
      'locked': 'warn',
      'suspended': 'accent',
      'banned': 'warn'
    };
    return colors[status] || '';
  }
}
