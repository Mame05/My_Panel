import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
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
import Swal from 'sweetalert2';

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

    this.dataSource.data = [...this.categories];
    this.updatePaginatedCategories();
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

  // Supprimer une catégorie ou proposer la désactivation si impossible
  deleteCategory(category: Category): void {
    console.log('Supprimer la catégorie:', category);
     Swal.fire({
        title: 'Supprimer cette catégorie ?',
        html: `Voulez-vous vraiment supprimer <strong>${category.name}</strong> ?<br>
               <small class="text-danger">Cette action est irréversible.</small>`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Oui, supprimer',
        cancelButtonText: 'Annuler',
        confirmButtonColor: '#d33',
        cancelButtonColor: '#6c757d',
      }).then((result) => {
        if (result.isConfirmed) {
          // Loader pendant l'appel
          Swal.fire({
            title: 'Suppression...',
            text: 'Veuillez patienter',
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading()
          });
    
          this.referenceDataService.deleteCategory(category.id).subscribe({
            next: () => {
              // Rafraîchir les données localement
              this.categories = this.categories.filter(c => c.id !== category.id);
              this.applyFilter(); // met à jour dataSource + pagination

              Swal.fire({
                title: 'Supprimé !',
                text: `La catégorie ${category.name} a été supprimée avec succès.`,
                icon: 'success',
                timer: 2000,
                timerProgressBar: true,
                showConfirmButton: false
              });
            },
            error: (error) => {
              Swal.close(); // Fermer le loader
    
              if (error.status === 400) {
                Swal.fire({
                  title: 'Impossible de supprimer cette catégorie',
                  html: `
                    <p>Elle contient des données(Sondages) associées donc elle ne peut pas être supprimée.</p>
                    <p>Vous pouvez désactiver cette catégorie à la place.</p>
                  `,
                  icon: 'warning',
                  confirmButtonText: 'Désactiver cette catégorie',
                  showCancelButton: true,
                  cancelButtonText: 'Annuler',
                  confirmButtonColor: '#3085d6',
                  cancelButtonColor: '#d33'
                }).then((result) => {
                  if (result.isConfirmed) {
                    this.toggleCategoryStatus(category);
                  }
                }); 
    
              } else if (error.status === 404) {
                Swal.fire({
                  title: 'Introuvable',
                  text: "La catégorie n'existe plus.",
                  icon: 'warning'
                });
              } else {
                Swal.fire({
                  title: 'Erreur',
                  text: "Une erreur s'est produite lors de la suppression.",
                  icon: 'error'
                });
              }
            }
          });
        }
      });
  }

  // Changer le statut d'un pays
    toggleCategoryStatus(category: Category) {
    const action = category.is_active ? 'désactiver' : 'activer';
  
    Swal.fire({
      title: `${action.charAt(0).toUpperCase() + action.slice(1)} cette catégorie ?`,
      html: `Voulez-vous vraiment <strong>${action}</strong> <strong>${category.name}</strong> ?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: `Oui, ${action}`,
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33'
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire({
          title: `${action.charAt(0).toUpperCase() + action.slice(1)}...`,
          text: 'Veuillez patienter',
          allowOutsideClick: false,
          didOpen: () => Swal.showLoading()
        });
  
        this.referenceDataService.toggleCategoryStatus(category.id).subscribe({
          next: (updateCategory) => {
            // Met à jour le pays dans la liste
            const index = this.categories.findIndex(c => c.id === category.id);
            if (index !== -1) {
              this.categories[index] = updateCategory;
              this.applyFilter(); // rafraîchit la table / grille
            }
  
            Swal.fire({
              title: 'Succès !',
              text: `La catégorie a été ${action} avec succès.`,
              icon: 'success',
              timer: 2000,
              timerProgressBar: true,
              showConfirmButton: false
            });
          },
          error: (err) => {
            Swal.fire({
              title: 'Erreur',
              text: "Une erreur est survenue lors de la mise à jour du statut.",
              icon: 'error'
            });
          }
        });
      }
    });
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

  // Méthodes pour les cards de statistique des catégories

/**
 * Retourne le nombre total de catégories
 */
getTotalCategories(): number {
  return this.categories?.length || 0;
}

/**
 * Retourne le nombre de catégories actives
 */
getActiveCategories(): number {
  return this.categories?.filter(c => c.is_active)?.length || 0;
}

/**
 * Retourne le nombre de catégories inactives
 */
getInactiveCategories(): number {
  return this.categories?.filter(c => !c.is_active)?.length || 0;
}

/**
 * Calcule le pourcentage de catégories actives
 */
getActivePercentage(): number {
  const total = this.getTotalCategories();
  if (total === 0) return 0;
  return Math.round((this.getActiveCategories() / total) * 100);
}

/**
 * Retourne le nombre total de sondages dans toutes les catégories
 */
getTotalSurveys(): number {
  return this.categories?.reduce((sum, category) => sum + (category._count?.surveys || 0), 0) || 0;
}

/**
 * Calcule la moyenne de sondages par catégorie
 */
getAverageSurveysPerCategory(): string {
  const total = this.getTotalCategories();
  if (total === 0) return '0';
  const average = this.getTotalSurveys() / total;
  return average.toFixed(1);
}

/**
 * Retourne le nombre de nouvelles catégories ajoutées ce mois
 * (basé sur created_at)
 */
getNewCategoriesThisMonth(): number {
  if (!this.categories) return 0;
  
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  
  return this.categories.filter(category => {
    const createdAt = new Date((category.created_at ?? '') as string);
    return createdAt >= startOfMonth;
  }).length;
}

/**
 * Retourne la catégorie la plus populaire (avec le plus de sondages)
 */
getMostPopularCategory(): any {
  if (!this.categories || this.categories.length === 0) {
    return null;
  }
  
  return this.categories.reduce((prev, current) => {
    return (current._count?.surveys || 0) > (prev._count?.surveys || 0) ? current : prev;
  });
}

/**
 * Retourne le nombre de catégories par statut (pour les filtres)
 */
getStatusCount(status: string): number {
  if (!this.categories) return 0;
  
  switch(status) {
    case 'active':
      return this.getActiveCategories();
    case 'inactive':
      return this.getInactiveCategories();
    default:
      return 0;
  }
}

/**
 * Optionnel: Retourne les 3 catégories avec le plus de sondages
 */
getTopCategoriesBySurveys(): any[] {
  if (!this.categories) return [];
  
  return [...this.categories]
    .sort((a, b) => (b._count?.surveys || 0) - (a._count?.surveys || 0))
    .slice(0, 3);
}

/**
 * Optionnel: Retourne les catégories sans sondages
 */
getCategoriesWithoutSurveys(): number {
  return this.categories?.filter(c => !c._count?.surveys || c._count?.surveys === 0)?.length || 0;
}

/**
 * Optionnel: Retourne les catégories triées par ordre (sort_order)
 */
getCategoriesByOrder(): any[] {
  if (!this.categories) return [];
  
  return [...this.categories].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
}

/**
 * Optionnel: Retourne les catégories avec description
 */
getCategoriesWithDescription(): number {
  return this.categories?.filter(c => c.description && c.description.trim() !== '')?.length || 0;
}

/**
 * Optionnel: Retourne les catégories sans description
 */
getCategoriesWithoutDescription(): number {
  return this.categories?.filter(c => !c.description || c.description.trim() === '')?.length || 0;
}

/**
 * Optionnel: Retourne les catégories avec icône personnalisée
 */
getCategoriesWithIcon(): number {
  return this.categories?.filter(c => c.icon && c.icon.trim() !== '')?.length || 0;
}

/**
 * Optionnel: Retourne les catégories avec couleur personnalisée
 */
getCategoriesWithColor(): number {
  return this.categories?.filter(c => c.color && c.color.trim() !== '')?.length || 0;
}

/**
 * Optionnel: Retourne les catégories les plus récentes
 */
getRecentCategories(limit: number = 5): any[] {
  if (!this.categories) return [];
  
  return [...this.categories]
    .sort((a, b) => new Date(b.created_at ?? '').getTime() - new Date(a.created_at ?? '').getTime())
    .slice(0, limit);
}

/**
 * Optionnel: Retourne la distribution des sondages par catégorie
 */
getSurveyDistributionByCategory(): { name: string; count: number; percentage: number; color?: string }[] {
  if (!this.categories) return [];
  
  const total = this.getTotalSurveys();
  
  return this.categories
    .map(category => ({
      name: category.name,
      count: category._count?.surveys || 0,
      percentage: total > 0 ? Math.round(((category._count?.surveys || 0) / total) * 100) : 0,
      color: category.color
    }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Optionnel: Retourne les couleurs uniques utilisées
 */
getUniqueColors(): string[] {
  if (!this.categories) return [];
  
  const colors = new Set(
    this.categories
      .filter(c => c.color)
      .map(c => c.color)
  );
  
  return Array.from(colors).filter((c): c is string => !!c);
}

/**
 * Optionnel: Retourne les icônes uniques utilisées
 */
getUniqueIcons(): string[] {
  if (!this.categories) return [];
  
  const icons = new Set(
    this.categories
      .filter(c => c.icon)
      .map(c => c.icon)
  );
  
  return Array.from(icons);
}

/**
 * Optionnel: Vérifie si une catégorie a des sondages
 */
categoryHasSurveys(categoryId: number): boolean {
  const category = this.categories?.find(c => c.id === categoryId);
  return category ? (category._count?.surveys || 0) > 0 : false;
}

/**
 * Optionnel: Retourne le pourcentage de catégories complètes
 * (avec nom, description, icône et couleur)
 */
getCompletePercentage(): number {
  if (!this.categories || this.categories.length === 0) return 0;
  
  const complete = this.categories.filter(c => 
    c.name && 
    c.description && 
    c.icon && 
    c.color
  ).length;
  
  return Math.round((complete / this.categories.length) * 100);
 }
}
