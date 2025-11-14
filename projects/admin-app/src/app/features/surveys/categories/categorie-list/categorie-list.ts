import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatRippleModule } from '@angular/material/core';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Category, ReferenceDataService } from 'shared-services/lib/reference-data/reference-data.service';
import { CategorieDetailDialog } from '../categorie-detail-dialog/categorie-detail-dialog';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { SelectionModel } from '@angular/cdk/collections';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { Router } from '@angular/router';

@Component({
  selector: 'app-categorie-list',
  standalone:true,
  imports: [CommonModule, ReactiveFormsModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatMenuModule,
    MatChipsModule,
    MatButtonToggleModule,
    MatTooltipModule,
    MatDividerModule,
    MatRippleModule,
    MatProgressSpinnerModule,
    MatDialogModule,
    MatCheckboxModule
  ],
  templateUrl: './categorie-list.html',
  styleUrls: ['./categorie-list.scss']
})
export class CategorieList implements OnInit{
  categories: Category[] = [];
  filteredCategories: Category[] = [];
  dataSource = new MatTableDataSource<Category>([]);
  paginatedCategories: Category[] = []; // Nouveau : pour la vue grille

  
  isLoading = false;
  errorMessage = '';
  
  searchText = '';
  viewMode: 'table' | 'grid' = 'table';
  
  displayedColumns = ['select','icon', 'name', 'description', 'color', 'actions'];

  columns = {
  select: true,
  icon: true,
  name: true,
  description: true,
  color: true,
  actions: true
};

   // ✅ SelectionModel pour la sélection des lignes
    selection = new SelectionModel<Category>(true, []); // true = multi-select
  
  // Paramètres de pagination
  pageSize = 12;
  pageIndex = 0;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(private referenceDataService: ReferenceDataService, private dialog: MatDialog, private router: Router) {}

  ngOnInit(): void {
    this.fetchCategories();
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  // Palette de couleurs prédéfinies
  private defaultColors = [
    '#F59E0B', // Orange
    '#3B82F6', // Bleu
    '#10B981', // Vert
    '#EF4444', // Rouge
    '#8B5CF6', // Violet
    '#EC4899', // Rose
    '#06B6D4', // Cyan
    '#F97316', // Orange foncé
    '#84CC16', // Lime
    '#6366F1', // Indigo
  ];

  fetchCategories(): void {
    this.isLoading = true;
    this.referenceDataService.getCategories().subscribe({
      next: (data) => {
        // Assigner une couleur par défaut si absente
        this.categories = data.map((category, index) => ({
          ...category,
          color: category.color || this.defaultColors[index % this.defaultColors.length],
          icon: category.icon || 'category',
          // Conversion en Date pour le pipe Angular
          createdAt: (category as any).createdAt ? new Date((category as any).createdAt) : undefined,
          updatedAt: (category as any).updatedAt ? new Date((category as any).updatedAt) : undefined
        }));
        this.applyFilter();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des catégories', error);
        this.errorMessage = 'Impossible de charger les catégories.';
        this.isLoading = false;
      }
    });
  }

  applyFilter(): void {
    let filtered = [...this.categories];

    // Filtre de recherche
    if (this.searchText) {
      const search = this.searchText.toLowerCase().trim();
      filtered = filtered.filter(category =>
        category.name?.toLowerCase().includes(search) ||
        category.description?.toLowerCase().includes(search)
      );
    }

    this.filteredCategories = filtered;
    this.dataSource.data = filtered;

    // Réinitialiser à la première page lors du filtrage
    this.pageIndex = 0;
    if (this.paginator) {
      this.paginator.pageIndex = 0;
    }
    
    // Mettre à jour la pagination pour la vue grille
    this.updatePaginatedCategories();
  }
  // Nouvelle méthode pour mettre à jour les catégories paginées
  updatePaginatedCategories(): void {
    const startIndex = this.pageIndex * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.paginatedCategories = this.filteredCategories.slice(startIndex, endIndex);
  }

  // Gestionnaire d'événements de pagination
  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.pageIndex = event.pageIndex;
    this.updatePaginatedCategories();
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
    this.applyFilter();
  }
  // Vérifie si une colonne doit être affichée
  isColumnVisible(column: string): boolean {
    return this.displayedColumns.includes(column);
  }

  getActiveFiltersCount(): number {
    let count = 0;
    if (this.searchText) count++;
    return count;
  }

  totalCount(): number {
    return this.filteredCategories.length;
  }

  refreshData(): void {
    this.fetchCategories();
  }

  // Obtenir une couleur de contraste pour le texte
  getContrastColor(hexColor: string | undefined): string {
    if (!hexColor) return '#000000';
    
    // Enlever le # si présent
    const hex = hexColor.replace('#', '');
    
    // Convertir en RGB
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    
    // Calculer la luminance
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    
    // Retourner blanc pour les couleurs sombres, noir pour les claires
    return luminance > 0.5 ? '#000000' : '#FFFFFF';
  }

  // Actions CRUD
  addCategory(): void {
    console.log('Ajouter une nouvelle catégorie');
    // Naviguer vers le formulaire
    this.router.navigate(['surveys/categories/create']); 
  }

  viewCategory(category: Category): void {
    console.log('Voir la catégorie:', category);
    // TODO: Ouvrir un dialog pour voir les détails
    const dialogRef = this.dialog.open(CategorieDetailDialog, {
    width: '600px',
    maxWidth: '90vw',
    data: category,
    autoFocus: false,
    panelClass: 'category-detail-dialog-container'
  });

  dialogRef.afterClosed().subscribe((result: { action: string; category: Category } | undefined)  => {
    if (result?.action === 'edit') {
      // Si l'utilisateur clique sur "Modifier" dans le dialog
      this.editCategory(result.category);
    }
  });
  }

  editCategory(category: Category): void {
    console.log('Modifier la catégorie:', category);
    // Naviguer vers le formulaire
    this.router.navigate(['surveys/categories', category.id, 'edit']);
  }

  deleteCategory(category: Category): void {
    console.log('Supprimer la catégorie:', category);
    // TODO: Confirmer et supprimer la catégorie
    if (confirm(`Êtes-vous sûr de vouloir supprimer la catégorie "${category.name}" ?`)) {
      // Appel API pour supprimer
      this.isLoading = true;
      // this.referenceDataService.deleteCategory(category.id).subscribe({
      //   next: () => {
      //     this.fetchCategories();
      //   },
      //   error: (error) => {
      //     console.error('Erreur lors de la suppression', error);
      //     this.isLoading = false;
      //   }
      // });
    }
  }
  // =======================
    // ✅ Méthodes pour la sélection
    // =======================
    isSelected(row: Category): boolean {
      return this.selection.isSelected(row);
    }
  
    toggleSelection(row: Category) {
      this.selection.toggle(row);
    }
  
    masterToggle() {
      this.isAllSelected() ? this.selection.clear() : this.selection.select(...this.filteredCategories);
    }
  
    isAllSelected(): boolean {
      return this.selection.selected.length === this.filteredCategories.length;
    }
}
