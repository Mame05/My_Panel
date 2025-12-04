// users-import-export.component.ts - VERSION CORRIGÉE

import { Component, OnInit, inject, signal, computed } from '@angular/core';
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
import { MatTooltipModule } from '@angular/material/tooltip';

// Services et interfaces
import { UsersService, User, UserQueryParams } from '@services/users';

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
    MatDividerModule,
    MatTooltipModule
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
  exportMessage = signal('');

  // Statistiques
  totalUsers = signal(0);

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
    { key: 'xp', label: 'XP', selected: false, category: 'account' },
    { key: 'available_points', label: 'Points disponibles', selected: false, category: 'account' },
    { key: 'total_points', label: 'Points totaux', selected: false, category: 'account' },

    // Activité
    { key: 'last_login_at', label: 'Dernière connexion', selected: false, category: 'activity' },
    { key: 'surveys_completed', label: 'Sondages complétés', selected: false, category: 'activity' },
    { key: 'created_at', label: 'Date d\'inscription', selected: true, category: 'activity' },
    { key: 'email_verified', label: 'Email vérifié', selected: false, category: 'activity' },
    { key: 'phone_verified', label: 'Téléphone vérifié', selected: false, category: 'activity' },

    // Démographique
    { key: 'gender', label: 'Genre', selected: false, category: 'demographic' },
    { key: 'birth_date', label: 'Date de naissance', selected: false, category: 'demographic' },
    { key: 'country', label: 'Pays', selected: true, category: 'demographic' },
    { key: 'region', label: 'Région', selected: false, category: 'demographic' },
    { key: 'city', label: 'Ville', selected: false, category: 'demographic' }
  ]);

  // ✅ Computed pour le nombre de colonnes sélectionnées
  selectedColumnsCount = computed(() => {
    return this.exportColumns().filter(c => c.selected).length;
  });

  // ✅ Catégories disponibles
  categories: Array<'personal' | 'account' | 'activity' | 'demographic'> = [
    'personal', 'account', 'activity', 'demographic'
  ];

  ngOnInit(): void {
    this.initializeForms();
    this.loadUserCount();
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
        this.totalUsers.set(stats.total_users || 0);
      }
    } catch (error) {
      console.error('Erreur chargement stats:', error);
      // Fallback: compter via une requête
      try {
        const response = await this.usersService.getAllUsers({ page: 1, limit: 1 }).toPromise();
        if (response?.pagination?.total) {
          this.totalUsers.set(response.pagination.total);
        }
      } catch (e) {
        console.error('Erreur fallback count:', e);
      }
    }
  }

  // ════════════════════════════════════════════════════════════
  // GESTION DES COLONNES
  // ════════════════════════════════════════════════════════════

  /**
   * ✅ Toggle une colonne individuelle
   */
  toggleColumn(column: ExportColumn): void {
    const columns = this.exportColumns();
    const index = columns.findIndex(c => c.key === column.key);

    if (index !== -1) {
      columns[index] = { ...columns[index], selected: !columns[index].selected };
      this.exportColumns.set([...columns]);
    }
  }

  /**
   * ✅ Toggle toutes les colonnes d'une catégorie
   */
  toggleCategory(category: string): void {
    const columns = this.exportColumns();
    const categoryColumns = columns.filter(c => c.category === category);
    const allSelected = categoryColumns.every(c => c.selected);

    // Toggle: si tout est sélectionné, tout désélectionner, sinon tout sélectionner
    const newValue = !allSelected;

    const updatedColumns = columns.map(c => {
      if (c.category === category) {
        return { ...c, selected: newValue };
      }
      return c;
    });

    this.exportColumns.set(updatedColumns);
  }

  /**
   * ✅ Vérifier si toutes les colonnes d'une catégorie sont sélectionnées
   */
  isCategorySelected(category: string): boolean {
    const categoryColumns = this.exportColumns().filter(c => c.category === category);
    return categoryColumns.length > 0 && categoryColumns.every(c => c.selected);
  }

  /**
   * ✅ Vérifier si une catégorie est partiellement sélectionnée
   */
  isCategoryPartiallySelected(category: string): boolean {
    const categoryColumns = this.exportColumns().filter(c => c.category === category);
    const selectedCount = categoryColumns.filter(c => c.selected).length;
    return selectedCount > 0 && selectedCount < categoryColumns.length;
  }

  /**
   * ✅ Sélectionner toutes les colonnes
   */
  selectAll(): void {
    const columns = this.exportColumns().map(c => ({ ...c, selected: true }));
    this.exportColumns.set(columns);
  }

  /**
   * ✅ Désélectionner toutes les colonnes
   */
  deselectAll(): void {
    const columns = this.exportColumns().map(c => ({ ...c, selected: false }));
    this.exportColumns.set(columns);
  }

  /**
   * ✅ Obtenir les colonnes d'une catégorie
   */
  getColumnsByCategory(category: string): ExportColumn[] {
    return this.exportColumns().filter(c => c.category === category);
  }

  // ════════════════════════════════════════════════════════════
  // EXPORT
  // ════════════════════════════════════════════════════════════

  /**
   * ✅ Exporter les utilisateurs
   */
  async exportUsers(): Promise<void> {
    const selectedColumns = this.exportColumns().filter(c => c.selected);

    if (selectedColumns.length === 0) {
      this.showNotification('Veuillez sélectionner au moins une colonne', 'error');
      return;
    }

    this.isExporting.set(true);
    this.exportProgress.set(0);
    this.exportMessage.set('Préparation de l\'export...');

    try {
      const allUsers: User[] = [];
      let page = 1;
      const limit = 100;
      let hasMore = true;
      let totalPages = 1;

      this.exportMessage.set('Récupération des données...');

      while (hasMore) {
        const response = await this.usersService.getAllUsers({
          page,
          limit
        } as UserQueryParams).toPromise();

        if (response && response.users && response.users.length > 0) {
          allUsers.push(...response.users);

          // ✅ CORRIGÉ: utiliser total_pages (snake_case)
          totalPages = response.pagination?.total_pages || response.pagination?.pages || 1;
          const progress = Math.min(10 + ((page / totalPages) * 60), 70);
          this.exportProgress.set(progress);
          this.exportMessage.set(`Récupération des données... (${allUsers.length} utilisateurs)`);

          // ✅ CORRIGÉ: utiliser has_next (snake_case)
          hasMore = response.pagination?.has_next || response.pagination?.hasNext || page < totalPages;
          page++;
        } else {
          hasMore = false;
        }

        // Sécurité: limiter à 100 pages max
        if (page > 100) {
          console.warn('Export limité à 10 000 utilisateurs');
          break;
        }
      }

      this.exportProgress.set(70);
      this.exportMessage.set('Génération du fichier...');

      if (allUsers.length === 0) {
        throw new Error('Aucun utilisateur trouvé');
      }

      const format = this.exportForm.get('format')?.value;

      this.exportProgress.set(80);

      if (format === 'excel') {
        await this.exportToExcel(allUsers, selectedColumns);
      } else {
        this.exportToCSV(allUsers, selectedColumns);
      }

      this.exportProgress.set(100);
      this.exportMessage.set('Export terminé !');

      this.showNotification(`Export réussi : ${allUsers.length} utilisateurs exportés`, 'success');

    } catch (error: any) {
      console.error('Erreur export:', error);
      this.showNotification(error?.message || 'Erreur lors de l\'export', 'error');
    } finally {
      setTimeout(() => {
        this.isExporting.set(false);
        this.exportProgress.set(0);
        this.exportMessage.set('');
      }, 1000);
    }
  }

  /**
   * ✅ Export CSV
   */
  private exportToCSV(users: User[], columns: ExportColumn[]): void {
    // En-têtes
    const headers = columns.map(c => c.label).join(';');

    // Données
    const rows = users.map(user => {
      return columns.map(col => {
        const value = this.getUserValue(user, col.key);
        // Échapper les valeurs contenant des points-virgules ou des guillemets
        if (typeof value === 'string' && (value.includes(';') || value.includes('"') || value.includes('\n'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value ?? '';
      }).join(';');
    });

    const csv = [headers, ...rows].join('\n');

    // Ajouter BOM pour Excel (support UTF-8)
    const BOM = '\ufeff';
    const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });

    // Télécharger
    this.downloadFile(blob, `utilisateurs_export_${this.getDateString()}.csv`);
  }

  /**
   * ✅ Export Excel
   */
  private async exportToExcel(users: User[], columns: ExportColumn[]): Promise<void> {
    try {
      // Importer la librairie xlsx dynamiquement
      const XLSX = await import('xlsx');

      // Préparer les données
      const data = users.map(user => {
        const row: Record<string, any> = {};
        columns.forEach(col => {
          row[col.label] = this.getUserValue(user, col.key);
        });
        return row;
      });

      // Créer le workbook
      const ws = XLSX.utils.json_to_sheet(data);

      // Ajuster la largeur des colonnes
      const colWidths = columns.map(col => ({
        wch: Math.max(col.label.length + 2, 15)
      }));
      ws['!cols'] = colWidths;

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Utilisateurs');

      // Télécharger
      XLSX.writeFile(wb, `utilisateurs_export_${this.getDateString()}.xlsx`);

    } catch (error) {
      console.error('Erreur import XLSX:', error);

      // Fallback vers CSV si xlsx non disponible
      this.showNotification('Module Excel non disponible, export en CSV...', 'info');
      this.exportToCSV(users, columns);
    }
  }

  /**
   * ✅ Télécharger un fichier
   */
  private downloadFile(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /**
   * ✅ Obtenir la date formatée pour le nom de fichier
   */
  private getDateString(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  /**
   * ✅ Extraire une valeur d'un utilisateur
   */
  private getUserValue(user: User, key: string): any {
    switch (key) {
      case 'role':
        return user.role?.name || 'Panéliste';

      case 'country':
        return user.country?.name || '';

      case 'region':
        return (user as any).region?.name || '';

      case 'city':
        return (user as any).city_ref?.name || (user as any).city || '';

      case 'status':
        return this.getStatusLabel(user.status);

      case 'gender':
        return this.getGenderLabel(user.gender);

      case 'email_verified':
        return user.email_verified ? 'Oui' : 'Non';

      case 'phone_verified':
        return user.phone_verified ? 'Oui' : 'Non';

      case 'surveys_completed':
        return user.surveys_completed || 0;

      case 'created_at':
      case 'last_login_at':
      case 'birth_date':
        const dateValue = (user as any)[key];
        if (!dateValue) return '';
        try {
          return new Date(dateValue).toLocaleDateString('fr-FR');
        } catch {
          return '';
        }

      default:
        return (user as any)[key] ?? '';
    }
  }

  /**
   * ✅ Label du statut
   */
  private getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      'active': 'Actif',
      'inactive': 'Inactif',
      'suspended': 'Suspendu',
      'banned': 'Banni'
    };
    return labels[status] || status || '';
  }

  /**
   * ✅ Label du genre
   */
  private getGenderLabel(gender: string | undefined): string {
    if (!gender) return '';
    const labels: Record<string, string> = {
      'M': 'Homme',
      'F': 'Femme',
      'other': 'Autre'
    };
    return labels[gender] || gender;
  }

  // ════════════════════════════════════════════════════════════
  // UTILITAIRES UI
  // ════════════════════════════════════════════════════════════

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

  /**
   * ✅ Afficher une notification
   */
  private showNotification(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    this.snackBar.open(message, 'Fermer', {
      duration: type === 'error' ? 5000 : 3000,
      panelClass: [`snack-${type}`],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }
}
