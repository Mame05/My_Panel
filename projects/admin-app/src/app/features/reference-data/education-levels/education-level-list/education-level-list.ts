import { SelectionModel } from '@angular/cdk/collections';
import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatOptionModule, MatRippleModule } from '@angular/material/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatTableDataSource } from '@angular/material/table';
import { EducationLevel, ReferenceDataService } from 'shared-services/lib/reference-data/reference-data.service';
import { EducationLevelDetailDialog } from '../education-level-detail-dialog/education-level-detail-dialog';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-education-level-list',
  standalone:true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatFormFieldModule,
    MatIconModule,
    MatPaginatorModule,
    MatTableModule,
    MatCardModule,
    MatOptionModule,
    MatSelectModule,
    MatInputModule,
    MatButtonModule,
    MatMenuModule,
    MatChipsModule,
    MatDividerModule,
    MatCheckboxModule,
    MatProgressSpinnerModule,
    MatButtonToggleModule,
    MatSortModule,
    MatTooltipModule,
    MatRippleModule,
    MatDialogModule
  ],
  templateUrl: './education-level-list.html',
  styleUrl: './education-level-list.scss'
})
export class EducationLevelList implements OnInit  {
  educationLevels: EducationLevel[] = [];
  isLoading = false;
  errorMessage = '';
  filteredEducationLevels: EducationLevel[] = [];
  dataSource = new MatTableDataSource<EducationLevel>([]);
  displayedColumns: string[] = [
    'select',
    'key',
    'name',
    'is_active',
    'user_count',
    'actions'
  ];
  viewMode: 'table' | 'grid' = 'table';

  searchText: string = '';
  statusFilter: string = '';

  columns = {
    select: true,
    key: true,
    name: true,
    is_active: true,
    user_count: true,
    actions: true
  };

  // SelectionModel pour la sélection des lignes
  selection = new SelectionModel<EducationLevel>(true, []);

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  constructor(private referenceDataService: ReferenceDataService,  private dialog: MatDialog, private router: Router) {}

  ngOnInit(): void {
    this.updateDisplayedColumns();
    this.loadEducationLevels();
  }

  ngAfterViewInit() {
  this.dataSource.paginator = this.paginator;
}

  loadEducationLevels(active?: boolean) {
    this.isLoading = true;
    this.errorMessage = '';

    this.referenceDataService.getEducationLevels().subscribe({
      next: (data) => {
        this.educationLevels = data;
        this.filteredEducationLevels = [...data];
        this.dataSource.data = data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error(err);
        this.errorMessage = 'Erreur lors du chargement des niveaux d\'éducation';
        this.isLoading = false;
      }
    });
  }

  applyFilter() {
    const filtered = this.educationLevels.filter((level) => {
      const matchesText =
        !this.searchText ||
        level.name.toLowerCase().includes(this.searchText.toLowerCase()) ||
        level.key.toLowerCase().includes(this.searchText.toLowerCase());

      const matchesStatus =
        !this.statusFilter ||
        (this.statusFilter === 'active' ? level.is_active : !level.is_active);

      return matchesText && matchesStatus;
    });

    this.filteredEducationLevels = filtered;
    this.dataSource.data = filtered;

    if (this.paginator) this.paginator.firstPage();
  }

  resetFilters() {
    this.searchText = '';
    this.statusFilter = '';
    this.applyFilter();
  }

  applyPreset(preset: 'all' | 'active' | 'inactive') {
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

  /** Renvoie le nombre de niveaux ayant un statut donné */
  getStatusCounts(status: string): number {
    return this.educationLevels.filter((level) =>
      status === 'active' ? level.is_active : !level.is_active
    ).length;
  }

  /** Renvoie le nombre de filtres actuellement actifs */
  getActiveFiltersCount(): number {
    let count = 0;
    if (this.searchText) count++;
    if (this.statusFilter) count++;
    return count;
  }

  onSearchChange() {
    this.applyFilter();
  }

  clearSearch() {
    this.searchText = '';
    this.applyFilter();
  }

  // Vérifie si une colonne doit être affichée
  isColumnVisible(column: string): boolean {
    return this.displayedColumns.includes(column);
  }
  updateDisplayedColumns() {
  this.displayedColumns = Object.keys(this.columns)
    .filter((key) => this.columns[key as keyof typeof this.columns]);
}


  // Méthodes d'action
  addEducationLevel() {
    console.log('Ajouter un niveau d\'éducation');
    // Naviguer vers le formulaire
    this.router.navigate(['reference-data/education-levels/create']);
  }

  viewEducationLevel(level: EducationLevel) {
    console.log('Voir niveau', level);
    this.dialog.open(EducationLevelDetailDialog, {
    width: '500px',
    data: level, // ✅ on passe le niveau sélectionné au dialog
    panelClass: 'education-level-dialog'
  });
  }

  editEducationLevel(level: EducationLevel) {
    console.log('Modifier niveau', level);
        // Naviguer vers le formulaire
    this.router.navigate(['reference-data/education-levels', level.id, 'edit']);
  }

  // Supprimer un pays ou proposer la désactivation si impossible
  deleteEducationLevel(level: EducationLevel) {
    console.log('Supprimer niveau', level);
    Swal.fire({
        title: 'Supprimer ce niveau d\'éducation ?',
        html: `Voulez-vous vraiment supprimer <strong>${level.name}</strong> ?<br>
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
    
          this.referenceDataService.deleteEducationLevel(level.id).subscribe({
            next: () => {
              // Mise à jour de la liste
              this.educationLevels = this.educationLevels.filter(c => c.id !== level.id);
              this.applyFilter(); // met à jour dataSource + pagination
    
              Swal.fire({
                title: 'Supprimé !',
                text: `Le niveau ${level.name} a été supprimé avec succès.`,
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
                  title: 'Impossible de supprimer ce niveau d\'éducation',
                  html: `
                    <p>Il contient des données(Utilisateur) associées donc il ne peut pas être supprimé.</p>
                    <p>Vous pouvez désactiver ce niveau à la place.</p>
                  `,
                  icon: 'warning',
                  confirmButtonText: 'Désactiver ce niveau',
                  showCancelButton: true,
                  cancelButtonText: 'Annuler',
                  confirmButtonColor: '#3085d6',
                  cancelButtonColor: '#d33'
                }).then((result) => {
                  if (result.isConfirmed) {
                    this.toggleEducationLevelStatus(level);
                  }
                }); 
    
              } else if (error.status === 404) {
                Swal.fire({
                  title: 'Introuvable',
                  text: "Le niveau d\'éducation n'existe plus.",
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
    toggleEducationLevelStatus(level: EducationLevel) {
    const action = level.is_active ? 'désactiver' : 'activer';
  
    Swal.fire({
      title: `${action.charAt(0).toUpperCase() + action.slice(1)} ce niveau d\'éducation ?`,
      html: `Voulez-vous vraiment <strong>${action}</strong> <strong>${level.name}</strong> ?`,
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
  
        this.referenceDataService.toggleEducationLevelStatus(level.id).subscribe({
          next: (updateEducationLevel) => {
            // Met à jour le niveau dans la liste
            const index = this.educationLevels.findIndex(c => c.id === level.id);
            if (index !== -1) {
              this.educationLevels[index] = updateEducationLevel;
              this.applyFilter(); // rafraîchit la table / grille
            }
  
            Swal.fire({
              title: 'Succès !',
              text: `Le niveau d\'éducation a été ${action} avec succès.`,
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
  

  // Méthode pour rafraîchir les données
  refreshData(): void {
    this.loadEducationLevels();
  }

  // Méthodes pour la sélection
  isSelected(row: EducationLevel): boolean {
    return this.selection.isSelected(row);
  }

  toggleSelection(row: EducationLevel) {
    this.selection.toggle(row);
  }

  masterToggle() {
    this.isAllSelected()
      ? this.selection.clear()
      : this.selection.select(...this.filteredEducationLevels);
  }

  isAllSelected(): boolean {
    return this.selection.selected.length === this.filteredEducationLevels.length;
  }

  totalCount(): number {
    return this.filteredEducationLevels.length;
  }

  // Méthodes pour les cards de statistiques des niveaux d'éducation

/**
 * Retourne le nombre total de niveaux d'éducation
 */
getTotalEducationLevels(): number {
  return this.educationLevels?.length || 0;
}

/**
 * Retourne le nombre de niveaux actifs
 */
getActiveLevels(): number {
  return this.educationLevels?.filter(l => l.is_active)?.length || 0;
}

/**
 * Retourne le nombre de niveaux inactifs
 */
getInactiveLevels(): number {
  return this.educationLevels?.filter(l => !l.is_active)?.length || 0;
}

/**
 * Calcule le pourcentage de niveaux actifs
 */
getActivePercentage(): number {
  const total = this.getTotalEducationLevels();
  if (total === 0) return 0;
  return Math.round((this.getActiveLevels() / total) * 100);
}

/**
 * Retourne le nombre total d'utilisateurs dans tous les niveaux
 */
getTotalUsers(): number {
  return this.educationLevels?.reduce((sum, level) => sum + (level.user_count || 0), 0) || 0;
}

/**
 * Calcule la moyenne d'utilisateurs par niveau
 */
getAverageUsersPerLevel(): string {
  const total = this.getTotalEducationLevels();
  if (total === 0) return '0';
  const average = this.getTotalUsers() / total;
  return average.toFixed(1);
}

/**
 * Retourne le nombre de nouveaux niveaux ajoutés ce mois
 * (basé sur created_at)
 */
getNewLevelsThisMonth(): number {
  if (!this.educationLevels) return 0;
  
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  
  return this.educationLevels.filter(level => {
    const createdAt = new Date((level.created_at ?? '') as string);
    return createdAt >= startOfMonth;
  }).length;
}

/**
 * Retourne le niveau d'éducation le plus populaire (avec le plus d'utilisateurs)
 */
getMostPopularLevel(): any {
  if (!this.educationLevels || this.educationLevels.length === 0) {
    return null;
  }
  
  return this.educationLevels.reduce((prev, current) => {
    return (current.user_count || 0) > (prev.user_count || 0) ? current : prev;
  });
}

/**
 * Retourne le nombre de niveaux par statut (pour les filtres)
 */
getStatusCount(status: string): number {
  if (!this.educationLevels) return 0;
  
  switch(status) {
    case 'active':
      return this.getActiveLevels();
    case 'inactive':
      return this.getInactiveLevels();
    default:
      return 0;
  }
}

/**
 * Optionnel: Retourne les 3 niveaux avec le plus d'utilisateurs
 */
getTopLevelsByUsers(): any[] {
  if (!this.educationLevels) return [];
  
  return [...this.educationLevels]
    .sort((a, b) => (b.user_count || 0) - (a.user_count || 0))
    .slice(0, 3);
}

/**
 * Optionnel: Retourne les niveaux sans utilisateurs
 */
getLevelsWithoutUsers(): number {
  return this.educationLevels?.filter(l => !l.user_count || l.user_count === 0)?.length || 0;
}

/**
 * Optionnel: Retourne les niveaux triés par ordre (sort_order)
 */
getLevelsByOrder(): any[] {
  if (!this.educationLevels) return [];
  
  return [...this.educationLevels].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
}

/**
 * Optionnel: Retourne les niveaux triés par niveau académique (level)
 */
getLevelsByAcademicLevel(): any[] {
  if (!this.educationLevels) return [];
  
  return [...this.educationLevels].sort((a, b) => (a.level_order || 0) - (b.level_order || 0));
}

/**
 * Optionnel: Retourne le niveau académique moyen
 */
getAverageAcademicLevel(): string {
  if (!this.educationLevels || this.educationLevels.length === 0) return '0';
  
  const sum = this.educationLevels.reduce((acc, level) => acc + (level.level_order || 0), 0);
  return (sum / this.educationLevels.length).toFixed(1);
}

/**
 * Optionnel: Retourne le niveau le plus élevé (academic level)
 */
getHighestAcademicLevel(): any {
  if (!this.educationLevels || this.educationLevels.length === 0) return null;
  
  return this.educationLevels.reduce((prev, current) => {
    return (current.level_order || 0) > (prev.level_order || 0) ? current : prev;
  });
}

/**
 * Optionnel: Retourne le niveau le plus bas (academic level)
 */
getLowestAcademicLevel(): any {
  if (!this.educationLevels || this.educationLevels.length === 0) return null;
  
  return this.educationLevels.reduce((prev, current) => {
    return (current.level_order || 0) < (prev.level_order || 0) ? current : prev;
  });
}

/**
 * Optionnel: Retourne les niveaux les plus récents
 */
getRecentLevels(limit: number = 5): any[] {
  if (!this.educationLevels) return [];
  
  return [...this.educationLevels]
    .sort((a, b) => new Date(b.created_at ?? '').getTime() - new Date(a.created_at ?? '').getTime())
    .slice(0, limit);
}

/**
 * Optionnel: Retourne la distribution des utilisateurs par niveau
 */
getUserDistributionByLevel(): { name: string; count: number; percentage: number }[] {
  if (!this.educationLevels) return [];
  
  const total = this.getTotalUsers();
  
  return this.educationLevels
    .map(level => ({
      name: level.name,
      count: level.user_count || 0,
      percentage: total > 0 ? Math.round(((level.user_count || 0) / total) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count);
}

}
