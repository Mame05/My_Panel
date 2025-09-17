// ================================================================
// FRAUD DETECTION COMPONENT
// ================================================================
// Fichier: projects/admin-app/src/app/features/security/fraud-detection/fraud-detection.component.ts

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
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatTabsModule } from '@angular/material/tabs';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {SecurityService} from '@services/security/security.service';

// Services


interface MultiAccount {
  device_fingerprint_id: number;
  account_count: number;
  user_ids: number[];
}

interface SuspiciousIP {
  ip_address: string;
  _count: { id: number };
}

@Component({
  selector: 'app-fraud-detection',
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
    MatDialogModule,
    MatTabsModule,
    MatExpansionModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule
  ],
  templateUrl: './fraud-detection.component.html',
  styleUrls: ['./fraud-detection.component.scss']
})
export class FraudDetectionComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private securityService = inject(SecurityService);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);
  private fb = inject(FormBuilder);

  // État
  isLoading = signal(false);
  selectedTab = signal(0);

  // Données
  multiAccounts = signal<MultiAccount[]>([]);
  suspiciousIPs = signal<SuspiciousIP[]>([]);
  fraudAttempts = signal<any[]>([]);

  // Pagination
  currentPage = signal(1);
  pageSize = signal(20);
  totalItems = signal(0);

  // Filtres
  filterForm!: FormGroup;

  // Colonnes des tableaux
  multiAccountColumns = ['device_id', 'accounts_count', 'user_ids', 'actions'];
  suspiciousIPColumns = ['ip_address', 'attempts_count', 'last_attempt', 'risk_level', 'actions'];
  fraudAttemptsColumns = ['timestamp', 'email', 'ip_address', 'device', 'reason', 'actions'];

  ngOnInit(): void {
    this.initializeForm();
    this.loadFraudData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForm(): void {
    this.filterForm = this.fb.group({
      dateRange: ['last_24h'],
      riskLevel: ['all'],
      searchTerm: ['']
    });

    // Écouter les changements de filtres
    this.filterForm.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.loadFraudData());
  }

  loadFraudData(): void {
    this.isLoading.set(true);

    this.securityService.getFraudDetection(this.currentPage(), this.pageSize())
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.multiAccounts.set(data.multi_accounts || []);
          this.suspiciousIPs.set(data.suspicious_ips || []);
          this.fraudAttempts.set(data.fraud_attempts || []);
          this.totalItems.set(data.pagination?.total || 0);
        },
        error: (error) => {
          this.snackBar.open('Erreur lors du chargement des données', 'OK', { duration: 3000 });
          console.error(error);
        },
        complete: () => this.isLoading.set(false)
      });
  }

  blockIP(ip: string, reason?: string): void {
    const finalReason = reason || 'Activité suspecte détectée';

    if (confirm(`Voulez-vous bloquer l'IP ${ip} ?\nRaison: ${finalReason}`)) {
      this.securityService.blockIP(ip, finalReason)
        .subscribe({
          next: () => {
            this.snackBar.open(`IP ${ip} bloquée avec succès`, 'OK', { duration: 3000 });
            this.loadFraudData();
          },
          error: () => {
            this.snackBar.open('Erreur lors du blocage de l\'IP', 'OK', { duration: 3000 });
          }
        });
    }
  }

  investigateDevice(deviceId: number): void {
    // Ouvrir un dialog pour plus de détails
    console.log('Investigating device:', deviceId);
    // TODO: Implémenter le dialog d'investigation
  }

  viewUserDetails(userId: number): void {
    // Naviguer vers les détails de l'utilisateur
    console.log('View user:', userId);
    // TODO: Navigation vers /users/:id
  }

  markAsFalsePositive(attempt: any): void {
    // Marquer comme faux positif
    console.log('Mark as false positive:', attempt);
    // TODO: Implémenter l'API
  }

  onPageChange(event: any): void {
    this.currentPage.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadFraudData();
  }

  onTabChange(index: number): void {
    this.selectedTab.set(index);
  }

  getRiskLevel(attemptCount: number): string {
    if (attemptCount > 10) return 'critical';
    if (attemptCount > 5) return 'high';
    if (attemptCount > 3) return 'medium';
    return 'low';
  }

  getRiskColor(level: string): string {
    const colors: Record<string, string> = {
      'critical': 'warn',
      'high': 'accent',
      'medium': 'primary',
      'low': ''
    };
    return colors[level] || '';
  }

  exportData(): void {
    // Export des données de fraude
    console.log('Exporting fraud data...');
    // TODO: Implémenter l'export
  }
}
