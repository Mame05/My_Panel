import { SelectionModel } from '@angular/cdk/collections';
import { CommonModule } from '@angular/common';
import { Component, OnInit,  ViewChild } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleChange, MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatRippleModule } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { Profession, ReferenceDataService } from 'shared-services/lib/reference-data/reference-data.service';
import { ProfessionDetailDialog } from '../profession-detail-dialog/profession-detail-dialog';
import { Router } from '@angular/router';


@Component({
  selector: 'app-profession-list',
  standalone: true,
  imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        MatIconModule,
        MatButtonModule,
        MatFormFieldModule,
        MatInputModule,
        MatCardModule,
        MatSelectModule,
        MatProgressSpinnerModule,
        MatMenuModule,
        MatChipsModule, 
        MatDividerModule,
        MatCheckboxModule,
        MatButtonToggleModule,
        MatPaginatorModule,
        MatTableModule,
        MatSortModule,
        MatRippleModule
  ],
  templateUrl: './profession-list.html',
  styleUrl: './profession-list.scss'
})
export class ProfessionList implements OnInit {
  professions: Profession[] = [];
  filteredProfessions: Profession[] = [];
  dataSource = new MatTableDataSource<Profession>([]);

  // Gestion de la sélection
  selection = new SelectionModel<Profession>(true, []);

  // Colonnes visibles
  visibleColumns: string[] = ['select', 'name', 'is_active', 'user_count', 'actions'];
  displayedColumns: string[] = [...this.visibleColumns];
  
  // Gestion des colonnes via le menu
  columns = {
    select: true,
    name: true,
    is_active: true,
    user_count: true,
    actions: true
  };
  
  viewMode: 'table' | 'grid' = 'table';

  searchText: string = '';
  statusFilter: string = '';
  isLoading = false;
  errorMessage = '';

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(private referenceDataService: ReferenceDataService, private router: Router, private dialog: MatDialog) {}

  ngOnInit(): void {
    this.updateDisplayedColumns();
    this.loadProfessions();
  }

  ngAfterViewInit(): void {
    if (this.paginator) this.dataSource.paginator = this.paginator;
    if (this.sort) this.dataSource.sort = this.sort;
  }

  loadProfessions(): void {
    this.isLoading = true;
    this.referenceDataService.getProfessions().subscribe({
      next: (data) => {
        this.professions = data;
        this.filteredProfessions = [...data];
        this.dataSource.data = data;
        this.isLoading = false;
        if (this.paginator) this.dataSource.paginator = this.paginator;
        if (this.sort) this.dataSource.sort = this.sort;
      },
      error: (err) => {
        console.error(err);
        this.errorMessage = 'Erreur lors du chargement des professions.';
        this.isLoading = false;
      }
    });
  }

  /** 🔍 Filtrage des professions */
  applyFilter(): void {
    this.filteredProfessions = this.professions.filter(p => {
      const matchesText =
        !this.searchText ||
        p.name.toLowerCase().includes(this.searchText.toLowerCase());

      const matchesStatus =
        !this.statusFilter ||
        (this.statusFilter === 'active' ? p.is_active : !p.is_active);

      return matchesText && matchesStatus;
    });

    this.dataSource.data = this.filteredProfessions;
    if (this.paginator) this.paginator.firstPage();
  }

  onSearchChange(): void {
    this.applyFilter();
  }

  clearSearch(): void {
    this.searchText = '';
    this.applyFilter();
  }

  resetFilters(): void {
    this.searchText = '';
    this.statusFilter = '';
    this.applyFilter();
  }

  /** ⚙️ Filtres rapides (All / Active / Inactive) */
  applyPreset(preset: 'all' | 'active' | 'inactive'): void {
    switch (preset) {
      case 'all':
        this.statusFilter = '';
        break;
      case 'active':
        this.statusFilter = 'active';
        break;
      case 'inactive':
        this.statusFilter = 'inactive';
        break;
    }
    this.applyFilter();
  }
  /** ✅ Renvoie le nombre de pays ayant un statut donné */
  getStatusCounts(status: string): number {
    return this.professions.filter((c) =>
      status === 'active' ? c.is_active : !c.is_active
    ).length;
  }


  /** 📊 Nombre de filtres actifs */
  getActiveFiltersCount(): number {
    let count = 0;
    if (this.searchText) count++;
    if (this.statusFilter) count++;
    return count;
  }

  /** ✅ Gestion de la sélection (Checkboxes) */
  isColumnVisible(column: string): boolean {
    return this.visibleColumns.includes(column);
  }
  updateDisplayedColumns() {
  this.displayedColumns = Object.keys(this.columns)
    .filter((key) => this.columns[key as keyof typeof this.columns]);
}


  toggleSelection(profession: Profession): void {
    this.selection.toggle(profession);
  }

  isSelected(profession: Profession): boolean {
    return this.selection.isSelected(profession);
  }

  isAllSelected(): boolean {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSource.data.length;
    return numSelected === numRows;
  }

  masterToggle(): void {
    if (this.isAllSelected()) {
      this.selection.clear();
    } else {
      this.dataSource.data.forEach(row => this.selection.select(row));
    }
  }

  /** 🧩 Gestion des actions */
  createNewProfession(): void {
    console.log('Ajouter une nouvelle profession');
    // Naviguer vers le formulaire
    this.router.navigate(['reference-data/professions/create']);
  }

  viewProfession(profession: Profession): void {
    console.log('Voir les détails de la profession', profession);
 this.dialog.open(ProfessionDetailDialog, {
    width: '400px',
    data: profession
  });
  }

  editProfession(profession: Profession): void {
    console.log('Modifier la profession', profession);
    // Naviguer vers le formulaire
    this.router.navigate(['reference-data/professions', profession.id, 'edit']);
  }

  deleteProfession(profession: Profession): void {
    console.log('Supprimer la profession', profession);
    // TODO: Afficher une confirmation puis supprimer
    // if (confirm(`Voulez-vous vraiment supprimer "${profession.name}" ?`)) {
    //   this.referenceDataService.deleteProfession(profession.id).subscribe({
    //     next: () => this.loadProfessions(),
    //     error: (err) => console.error(err)
    //   });
    // }
  }

  refreshData(): void {
    this.selection.clear();
    this.loadProfessions();
  }

  toggleViewMode(): void {
    this.viewMode = this.viewMode === 'table' ? 'grid' : 'table';
  }
  totalCount(): number {
    return this.professions.length;
  }

  // Méthodes pour les cards statistiques

/**
 * Retourne le nombre total de professions
 */
getTotalProfessions(): number {
  return this.professions?.length || 0;
}

/**
 * Retourne le nombre de professions actives
 */
getActiveProfessions(): number {
  return this.professions?.filter(p => p.is_active)?.length || 0;
}

/**
 * Retourne le nombre de professions inactives
 */
getInactiveProfessions(): number {
  return this.professions?.filter(p => !p.is_active)?.length || 0;
}

/**
 * Calcule le pourcentage de professions actives
 */
getActivePercentage(): number {
  const total = this.getTotalProfessions();
  if (total === 0) return 0;
  return Math.round((this.getActiveProfessions() / total) * 100);
}

/**
 * Retourne le nombre total d'utilisateurs dans toutes les professions
 */
getTotalUsers(): number {
  return this.professions?.reduce((sum, profession) => sum + (profession.user_count || 0), 0) || 0;
}

/**
 * Calcule la moyenne d'utilisateurs par profession
 */
getAverageUsersPerProfession(): string {
  const total = this.getTotalProfessions();
  if (total === 0) return '0';
  const average = this.getTotalUsers() / total;
  return average.toFixed(1);
}

/**
 * Retourne le nombre de nouvelles professions ajoutées ce mois
 * (basé sur created_at)
 */
getNewProfessionsThisMonth(): number {
  if (!this.professions) return 0;
  
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  
  return this.professions.filter(profession => {
    const createdAt = new Date((profession.created_at ?? '') as string);
    return createdAt >= startOfMonth;
  }).length;
}

/**
 * Retourne le nombre de catégories uniques
 */
getTotalCategories(): number {
  if (!this.professions) return 0;
  
  const categories = new Set(
    this.professions
      .filter(p => p.category)
      .map(p => p.category)
  );
  
  return categories.size;
}

/**
 * Retourne le nombre de professions sans catégorie
 */
getProfessionsWithoutCategory(): number {
  return this.professions?.filter(p => !p.category || p.category.trim() === '')?.length || 0;
}

/**
 * Retourne le nombre de professions par statut (pour les filtres)
 */
getStatusCount(status: string): number {
  if (!this.professions) return 0;
  
  switch(status) {
    case 'active':
      return this.getActiveProfessions();
    case 'inactive':
      return this.getInactiveProfessions();
    default:
      return 0;
  }
}

/**
 * Optionnel: Retourne les 3 professions avec le plus d'utilisateurs
 */
getTopProfessionsByUsers(): any[] {
  if (!this.professions) return [];
  
  return [...this.professions]
    .sort((a, b) => (b.user_count || 0) - (a.user_count || 0))
    .slice(0, 3);
}

/**
 * Optionnel: Retourne les professions sans utilisateurs
 */
getProfessionsWithoutUsers(): number {
  return this.professions?.filter(p => !p.user_count || p.user_count === 0)?.length || 0;
}

/**
 * Optionnel: Retourne toutes les catégories avec leur nombre de professions
 */
getCategoriesWithCount(): { name: string; count: number }[] {
  if (!this.professions) return [];
  
  const categoriesMap = new Map<string, number>();
  
  this.professions.forEach(profession => {
    const category = profession.category || 'Sans catégorie';
    categoriesMap.set(category, (categoriesMap.get(category) || 0) + 1);
  });
  
  return Array.from(categoriesMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Optionnel: Retourne les professions les plus récentes
 */
getRecentProfessions(limit: number = 5): any[] {
  if (!this.professions) return [];
  
  return [...this.professions]
    .sort((a, b) => new Date(b.created_at ?? '').getTime() - new Date(a.created_at ?? '').getTime())
    .slice(0, limit);
}
  
}
