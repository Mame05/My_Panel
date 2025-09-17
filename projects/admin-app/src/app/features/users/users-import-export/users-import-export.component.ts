// ================================================================
// USERS IMPORT/EXPORT COMPONENT - VERSION FINALE
// ================================================================
// Fichier: projects/admin-app/src/app/features/users/users-import-export/users-import-export.component.ts

import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';

// Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';

// Services et interfaces
import { UsersService }  from '@services/users';
import { UserQueryParams } from 'projects/shared-services/src/lib/users/dto/user-query.dto';
import { User } from 'projects/shared-services/src/lib/users/models/user.interface';

interface ExportColumn {
  key: string;
  label: string;
  selected: boolean;
  category: 'personal' | 'account' | 'activity' | 'demographic';
}

@Component({
  selector: 'app-users-import-export',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatRadioModule,
    MatProgressBarModule,
    MatSnackBarModule,
    MatChipsModule,
    MatDividerModule
  ],
  templateUrl: './users-import-export.component.html',
  styleUrls: ['./users-import-export.component.scss']
})
export class UsersImportExportComponent implements OnInit {
  private fb = inject(FormBuilder);
  private usersService = inject(UsersService);
  private snackBar = inject(MatSnackBar);

  // Export settings
  exportForm!: FormGroup;
  isExporting = signal(false);
  exportProgress = signal(0);

  // Colonnes disponibles pour l'export
  exportColumns = signal<ExportColumn[]>([
    // Informations personnelles
    { key: 'id', label: 'ID', selected: true, category: 'personal' },
    { key: 'firstname', label: 'Prénom', selected: true, category: 'personal' },
    { key: 'lastname', label: 'Nom', selected: true, category: 'personal' },
    { key: 'email', label: 'Email', selected: true, category: 'personal' },
    { key: 'phone', label: 'Téléphone', selected: true, category: 'personal' },

    // Informations du compte
    { key: 'role', label: 'Rôle', selected: true, category: 'account' },
    { key: 'status', label: 'Statut', selected: true, category: 'account' },
    { key: 'level', label: 'Niveau', selected: false, category: 'account' },
    { key: 'available_points', label: 'Points disponibles', selected: false, category: 'account' },
    { key: 'total_points', label: 'Points totaux', selected: false, category: 'account' },

    // Activité
    { key: 'last_login_at', label: 'Dernière connexion', selected: false, category: 'activity' },
    { key: 'surveys_completed', label: 'Sondages complétés', selected: false, category: 'activity' },
    { key: 'created_at', label: 'Date d\'inscription', selected: true, category: 'activity' },

    // Démographique
    { key: 'gender', label: 'Genre', selected: false, category: 'demographic' },
    { key: 'birth_date', label: 'Date de naissance', selected: false, category: 'demographic' },
    { key: 'country', label: 'Pays', selected: true, category: 'demographic' },
    { key: 'city', label: 'Ville', selected: false, category: 'demographic' }
  ]);

  // Statistiques
  totalUsers = signal(0);
  selectedColumnsCount = signal(0);

  ngOnInit(): void {
    this.initializeForms();
    this.loadUserCount();
    this.updateSelectedCount();
  }

  private initializeForms(): void {
    this.exportForm = this.fb.group({
      format: ['csv'] // 'excel' ou 'csv'
    });
  }

  private async loadUserCount(): Promise<void> {
    try {
      const stats = await this.usersService.getUserStats().toPromise();
      if (stats) {
        this.totalUsers.set(stats.total_users);
      }
    } catch (error) {
      console.error('Erreur chargement stats:', error);
    }
  }

  toggleColumn(column: ExportColumn): void {
    column.selected = !column.selected;
    this.updateSelectedCount();
  }

  toggleCategory(category: string): void {
    const columns = this.exportColumns();
    const categoryColumns = columns.filter(c => c.category === category);
    const allSelected = categoryColumns.every(c => c.selected);

    categoryColumns.forEach(c => c.selected = !allSelected);
    this.exportColumns.set([...columns]);
    this.updateSelectedCount();
  }

  isCategorySelected(category: string): boolean {
    return this.exportColumns()
      .filter(c => c.category === category)
      .every(c => c.selected);
  }

  isCategoryPartiallySelected(category: string): boolean {
    const categoryColumns = this.exportColumns().filter(c => c.category === category);
    const selectedCount = categoryColumns.filter(c => c.selected).length;
    return selectedCount > 0 && selectedCount < categoryColumns.length;
  }

  selectAll(): void {
    const columns = this.exportColumns();
    columns.forEach(c => c.selected = true);
    this.exportColumns.set([...columns]);
    this.updateSelectedCount();
  }

  deselectAll(): void {
    const columns = this.exportColumns();
    columns.forEach(c => c.selected = false);
    this.exportColumns.set([...columns]);
    this.updateSelectedCount();
  }

  private updateSelectedCount(): void {
    const count = this.exportColumns().filter(c => c.selected).length;
    this.selectedColumnsCount.set(count);
  }

  getColumnsByCategory(category: string): ExportColumn[] {
    return this.exportColumns().filter(c => c.category === category);
  }

  async exportUsers(): Promise<void> {
    const selectedColumns = this.exportColumns().filter(c => c.selected);

    if (selectedColumns.length === 0) {
      this.snackBar.open('Veuillez sélectionner au moins une colonne', 'OK', { duration: 3000 });
      return;
    }

    this.isExporting.set(true);
    this.exportProgress.set(10);

    try {
      // Récupérer TOUS les utilisateurs en plusieurs requêtes si nécessaire
      const allUsers: User[] = [];
      let page = 1;
      const limit = 100;
      let hasMore = true;

      while (hasMore) {
        this.exportProgress.set(Math.min(10 + (page * 10), 50));

        const response = await this.usersService.getAllUsers({
          page,
          limit
        } as UserQueryParams).toPromise();

        if (response && response.users && response.users.length > 0) {
          allUsers.push(...response.users);
          hasMore = response.pagination.hasNext || false;
          page++;
        } else {
          hasMore = false;
        }
      }

      this.exportProgress.set(70);

      if (allUsers.length === 0) {
        throw new Error('Aucun utilisateur trouvé');
      }

      // Générer l'export
      const format = this.exportForm.get('format')?.value;
      if (format === 'excel') {
        await this.exportToExcel(allUsers, selectedColumns);
      } else {
        this.exportToCSV(allUsers, selectedColumns);
      }

      this.exportProgress.set(100);

      this.snackBar.open(`Export réussi : ${allUsers.length} utilisateurs exportés`, 'OK', { duration: 3000 });
    } catch (error) {
      console.error('Erreur export:', error);
      this.snackBar.open('Erreur lors de l\'export', 'OK', { duration: 3000 });
    } finally {
      setTimeout(() => {
        this.isExporting.set(false);
        this.exportProgress.set(0);
      }, 500);
    }
  }

  private exportToCSV(users: User[], columns: ExportColumn[]): void {
    // En-têtes
    const headers = columns.map(c => c.label).join(';');

    // Données
    const rows = users.map(user => {
      return columns.map(col => {
        const value = this.getUserValue(user, col.key);
        // Échapper les valeurs contenant des points-virgules ou des guillemets
        if (typeof value === 'string' && (value.includes(';') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value || '';
      }).join(';');
    });

    const csv = [headers, ...rows].join('\n');

    // Ajouter BOM pour Excel
    const BOM = '\ufeff';
    const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });

    // Télécharger
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `utilisateurs_export_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  private async exportToExcel(users: User[], columns: ExportColumn[]): Promise<void> {
    try {
      // Importer la librairie xlsx dynamiquement
      const XLSX = await import('xlsx');

      // Préparer les données
      const data = users.map(user => {
        const row: any = {};
        columns.forEach(col => {
          row[col.label] = this.getUserValue(user, col.key);
        });
        return row;
      });

      // Créer le workbook
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Utilisateurs');

      // Télécharger
      XLSX.writeFile(wb, `utilisateurs_export_${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (error) {
      console.error('Erreur import XLSX:', error);
      this.snackBar.open('Erreur : Installez xlsx avec "npm install xlsx"', 'OK', { duration: 5000 });
    }
  }

  private getUserValue(user: User, key: string): any {
    switch(key) {
      case 'role':
        return user.role?.name || 'Panéliste';
      case 'country':
        return user.country?.name || '';
      case 'status':
        return this.getStatusLabel(user.status);
      case 'surveys_completed':
        return user.surveys_completed || 0;
      case 'created_at':
      case 'last_login_at':
      case 'birth_date':
        const dateValue = (user as any)[key];
        return dateValue ? new Date(dateValue).toLocaleDateString('fr-FR') : '';
      default:
        return (user as any)[key] || '';
    }
  }

  private getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      'active': 'Actif',
      'inactive': 'Inactif',
      'suspended': 'Suspendu',
      'banned': 'Banni'
    };
    return labels[status] || status;
  }

  getCategoryIcon(category: string): string {
    const icons: Record<string, string> = {
      'personal': 'person',
      'account': 'account_circle',
      'activity': 'trending_up',
      'demographic': 'public'
    };
    return icons[category] || 'folder';
  }

  getCategoryLabel(category: string): string {
    const labels: Record<string, string> = {
      'personal': 'Informations personnelles',
      'account': 'Compte',
      'activity': 'Activité',
      'demographic': 'Démographie'
    };
    return labels[category] || category;
  }
}
