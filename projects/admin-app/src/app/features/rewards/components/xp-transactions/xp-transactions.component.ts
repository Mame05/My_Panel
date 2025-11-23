// ================================================================
// XP TRANSACTIONS COMPONENT - TYPESCRIPT
// projects/admin-app/src/app/features/rewards/components/xp-transactions/xp-transactions.component.ts
// ================================================================

import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { RewardsAdminService, XpTransaction } from '../../services/rewards-admin.service';

interface TransactionStats {
  totalTransactions: number;
  totalXpAwarded: number;
  avgXpPerTransaction: number;
  topAction: { type: string; count: number };
}

@Component({
  selector: 'app-xp-transactions',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatTooltipModule,
    MatSelectModule,
    MatFormFieldModule,
    MatInputModule,
    MatTableModule,
    MatPaginatorModule
  ],
  templateUrl: './xp-transactions.component.html',
  styleUrls: ['./xp-transactions.component.scss']
})
export class XpTransactionsComponent implements OnInit {
  loading = signal(false);
  transactions = signal<XpTransaction[]>([]);

  // Pagination
  currentPage = signal(1);
  pageSize = signal(50);
  totalTransactions = signal(0);
  totalPages = signal(0);

  // Filters
  selectedActionType = signal<string>('all');
  searchUserId = signal<number | null>(null);
  searchQuery = signal('');

  // Action types
  actionTypes = [
    { value: 'all', label: 'Toutes les actions', icon: 'all_inclusive', color: '#6b7280' },
    { value: 'survey_completion', label: 'Sondage complété', icon: 'poll', color: '#3b82f6' },
    { value: 'daily_login', label: 'Connexion quotidienne', icon: 'login', color: '#10b981' },
    { value: 'comment', label: 'Commentaire', icon: 'comment', color: '#ec4899' },
    { value: 'like', label: 'Like', icon: 'thumb_up', color: '#f59e0b' },
    { value: 'referral', label: 'Parrainage', icon: 'group_add', color: '#8b5cf6' },
    { value: 'admin_adjustment', label: 'Ajustement admin', icon: 'admin_panel_settings', color: '#ef4444' }
  ];

  // Computed stats
  stats = computed((): TransactionStats => {
    const txs = this.transactions();

    if (txs.length === 0) {
      return {
        totalTransactions: 0,
        totalXpAwarded: 0,
        avgXpPerTransaction: 0,
        topAction: { type: 'N/A', count: 0 }
      };
    }

    const totalXpAwarded = txs.reduce((sum, tx) => sum + tx.amount, 0);
    const avgXpPerTransaction = Math.round(totalXpAwarded / txs.length);

    // Count by action type
    const actionCounts = new Map<string, number>();
    txs.forEach(tx => {
      const count = actionCounts.get(tx.action_type) || 0;
      actionCounts.set(tx.action_type, count + 1);
    });

    // Find top action
    let topAction = { type: 'N/A', count: 0 };
    actionCounts.forEach((count, type) => {
      if (count > topAction.count) {
        topAction = { type, count };
      }
    });

    return {
      totalTransactions: this.totalTransactions(),
      totalXpAwarded,
      avgXpPerTransaction,
      topAction
    };
  });

  displayedColumns = ['date', 'user', 'action', 'amount', 'source', 'description'];

  constructor(private rewardsService: RewardsAdminService) {}

  ngOnInit(): void {
    this.loadTransactions();
  }

  /**
   * 📋 Charger les transactions
   */
  loadTransactions(): void {
    this.loading.set(true);

    const actionType = this.selectedActionType() === 'all' ? undefined : this.selectedActionType();
    const userId = this.searchUserId();

    this.rewardsService.getXpTransactions(
      this.currentPage(),
      this.pageSize(),
      userId || undefined,
      actionType
    ).subscribe({
      next: (response) => {
        this.transactions.set(response.data);
        this.totalTransactions.set(response.meta.total);
        this.totalPages.set(response.meta.totalPages);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Erreur chargement transactions:', error);
        this.loading.set(false);
      }
    });
  }

  /**
   * 🔄 Changer le type d'action
   */
  onActionTypeChange(type: string): void {
    this.selectedActionType.set(type);
    this.currentPage.set(1);
    this.loadTransactions();
  }

  /**
   * 🔍 Rechercher par utilisateur
   */
  onSearch(): void {
    const query = this.searchQuery().trim();
    if (query && !isNaN(Number(query))) {
      this.searchUserId.set(Number(query));
    } else {
      this.searchUserId.set(null);
    }
    this.currentPage.set(1);
    this.loadTransactions();
  }

  /**
   * ❌ Clear filters
   */
  clearFilters(): void {
    this.selectedActionType.set('all');
    this.searchQuery.set('');
    this.searchUserId.set(null);
    this.currentPage.set(1);
    this.loadTransactions();
  }

  /**
   * 📄 Pagination
   */
  onPageChange(event: PageEvent): void {
    this.currentPage.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadTransactions();
  }

  /**
   * 🔄 Refresh
   */
  refresh(): void {
    this.loadTransactions();
  }

  /**
   * 🎨 Obtenir l'icône pour le type d'action
   */
  getActionIcon(actionType: string): string {
    const action = this.actionTypes.find(a => a.value === actionType);
    return action?.icon || 'star';
  }

  /**
   * 🎨 Obtenir la couleur pour le type d'action
   */
  getActionColor(actionType: string): string {
    const action = this.actionTypes.find(a => a.value === actionType);
    return action?.color || '#6b7280';
  }

  /**
   * 🎨 Obtenir le label pour le type d'action
   */
  getActionLabel(actionType: string): string {
    const action = this.actionTypes.find(a => a.value === actionType);
    return action?.label || actionType;
  }

  /**
   * 🎨 Obtenir l'icône pour le type de source
   */
  getSourceIcon(sourceType: string): string {
    const icons: Record<string, string> = {
      survey: 'poll',
      user: 'person',
      system: 'settings',
      admin: 'admin_panel_settings'
    };
    return icons[sourceType] || 'help_outline';
  }

  /**
   * 🎯 Formater les nombres
   */
  formatNumber(num: number): string {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toString();
  }

  /**
   * 📅 Formater la date
   */
  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /**
   * 📅 Date relative (il y a X temps)
   */
  getRelativeTime(date: Date): string {
    const now = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 7) return this.formatDate(date);
    if (days > 0) return `Il y a ${days} jour${days > 1 ? 's' : ''}`;
    if (hours > 0) return `Il y a ${hours} heure${hours > 1 ? 's' : ''}`;
    if (minutes > 0) return `Il y a ${minutes} minute${minutes > 1 ? 's' : ''}`;
    return 'À l\'instant';
  }

  /**
   * 📤 Exporter les transactions
   */
  exportTransactions(): void {
    const data = this.transactions().map(tx => ({
      date: this.formatDate(tx.created_at),
      user_id: tx.user_id,
      action_type: tx.action_type,
      source_type: tx.source_type,
      amount: tx.amount,
      description: tx.description
    }));

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xp-transactions-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  /**
   * 🔄 TrackBy pour optimiser le rendering
   */
  trackByTransactionId(index: number, transaction: XpTransaction): number {
    return transaction.id;
  }

  /**
   * 📊 Vérifie si des filtres sont actifs
   */
  hasActiveFilters(): boolean {
    return this.selectedActionType() !== 'all' || !!this.searchUserId();
  }

  /**
   * 🔢 Compte les filtres actifs
   */
  getActiveFiltersCount(): number {
    let count = 0;
    if (this.selectedActionType() !== 'all') count++;
    if (this.searchUserId()) count++;
    return count;
  }

}
