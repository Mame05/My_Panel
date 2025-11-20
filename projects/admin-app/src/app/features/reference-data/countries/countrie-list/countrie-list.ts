import { SelectionModel } from '@angular/cdk/collections';
import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatOptionModule } from '@angular/material/core';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { Country, ReferenceDataService } from 'shared-services/lib/reference-data/reference-data.service';
import { ActivatedRoute, Router, RouterLink, RouterModule } from '@angular/router';
import Swal from 'sweetalert2';


@Component({
  selector: 'app-countrie-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule,
             MatFormFieldModule, MatIconModule,
             MatPaginatorModule, MatTableModule, 
             MatCardModule, MatOptionModule, 
             MatSelectModule,MatInputModule,
             MatButtonModule, MatMenuModule,
             MatChipsModule, MatDividerModule,
             MatCheckboxModule, MatProgressSpinnerModule,
             MatButtonToggleModule,
             RouterLink
            ],
  templateUrl: './countrie-list.html',
  styleUrl: './countrie-list.scss'
})
export class CountrieList implements OnInit {
  countries: Country[] = [];
  isLoading = false;
  errorMessage = '';
  filteredCountries: Country[] = [];
  dataSource = new MatTableDataSource<Country>([]);
  displayedColumns: string[] = ['select', 'code', 'name', 'short_name', 'is_active', 'user_count', 'actions'];
  viewMode: 'table' | 'grid' = 'table'; // 👈 mode par défaut (tableau ou grille)

  searchText: string = '';
  statusFilter: string = '';
  filterPresets: any;
  columns = {
  select: true,
  code: true,
  name: true,
  short_name: true,
  is_active: true,
  user_count: true,
  actions: true
};

  // ✅ SelectionModel pour la sélection des lignes
  selection = new SelectionModel<Country>(true, []); // true = multi-select



  constructor(private referenceDataService: ReferenceDataService, private router: Router, public route: ActivatedRoute) {}

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  ngOnInit(): void {
    this.updateDisplayedColumns();
    this.loadCountries();
    this.filteredCountries = [...this.countries];
  }
  ngAfterViewInit() {
  this.dataSource.paginator = this.paginator;
}

  loadCountries(active?: boolean) {
    this.isLoading = true;
    this.errorMessage = '';

    this.referenceDataService.getCountries(active).subscribe({
      next: (data) => {
        this.countries = data;
        console.log('les donnée:', data);
        this.filteredCountries = [...data];
        this.dataSource.data = data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error(err);
        this.errorMessage = 'Erreur lors du chargement des pays';
        this.isLoading = false;
      }
    });
  }
  applyFilter() {
    const filtered = this.countries.filter(c => {
      const matchesText = 
        !this.searchText || 
         c.name.toLowerCase().includes(this.searchText.toLowerCase()) || 
         c.code.toLowerCase().includes(this.searchText.toLowerCase());
      const matchesStatus = 
         !this.statusFilter || 
         (this.statusFilter === 'active' ? c.is_active : !c.is_active);
      return matchesText && matchesStatus;
    });

    this.filteredCountries = filtered;
    this.dataSource.data = filtered;

    if (this.paginator) this.paginator.firstPage();
  }

  resetFilters() {
    this.searchText = '';
    this.statusFilter = '';
    this.applyFilter();
  }

  // Dans ton CountrieList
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

  /** ✅ Renvoie le nombre de pays ayant un statut donné */
  getStatusCounts(status: string): number {
    return this.countries.filter((c) =>
      status === 'active' ? c.is_active : !c.is_active
    ).length;
  }

  /** ✅ Renvoie le nombre de filtres actuellement actifs */
  getActiveFiltersCount(): number {
    let count = 0;
    if (this.searchText) count++;
    if (this.statusFilter) count++;
    return count;
  }

  exportCountries() {
    console.log('Exporter les pays');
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
   trackByCountryId(index: number, country: any) {
    return country.id;
  }

  // Gestion des actions

   addCountry() {
    console.log('Ajouter un pays');
    // Naviguer vers le formulaire
    this.router.navigate(['reference-data/countries/create']);
  }
  viewCountry(country: Country) {
    // Navigation relative pour rester dans le module reference-data
    this.router.navigate([country.id], {relativeTo: this.route});
  }

  editCountry(country: any) {
    console.log('Modifier pays', country);
    // Naviguer vers le formulaire
    this.router.navigate(['reference-data/countries', country.id, 'edit']);
  }

  // Supprimer un pays ou proposer la désactivation si impossible
deleteCountry(country: any) {
  console.log('Supprimer pays', country);

  Swal.fire({
    title: 'Supprimer ce pays ?',
    html: `Voulez-vous vraiment supprimer <strong>${country.name}</strong> ?<br>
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

      this.referenceDataService.deleteCountry(country.id).subscribe({
        next: () => {
          // Mise à jour du tableau interne
          this.countries = this.countries.filter(c => c.id !== country.id);
          // 🔥 Mise à jour de la MatTable
          this.dataSource.data = [...this.countries];

          // 🔥 Si tu veux actualiser les filtres actifs
          this.applyFilter();

          Swal.fire({
            title: 'Supprimé !',
            text: `Le pays ${country.name} a été supprimé avec succès.`,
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
              title: 'Impossible de supprimer ce pays',
              html: `
                <p>Il contient des données(Utilisateur, Région, ...) associées donc il ne peut pas être supprimé.</p>
                <p>Vous pouvez désactiver ce pays à la place.</p>
              `,
              icon: 'warning',
              confirmButtonText: 'Désactiver ce pays',
              showCancelButton: true,
              cancelButtonText: 'Annuler',
              confirmButtonColor: '#3085d6',
              cancelButtonColor: '#d33'
            }).then((result) => {
              if (result.isConfirmed) {
                this.toggleCountryStatus(country);
              }
            }); 

          } else if (error.status === 404) {
            Swal.fire({
              title: 'Introuvable',
              text: "Le pays n'existe plus.",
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
  toggleCountryStatus(country: Country) {
  const action = country.is_active ? 'désactiver' : 'activer';

  Swal.fire({
    title: `${action.charAt(0).toUpperCase() + action.slice(1)} ce pays ?`,
    html: `Voulez-vous vraiment <strong>${action}</strong> <strong>${country.name}</strong> ?`,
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

      this.referenceDataService.toggleCountryStatus(country.id).subscribe({
        next: (updatedCountry) => {
          // Met à jour le pays dans la liste
          const index = this.countries.findIndex(c => c.id === country.id);
          if (index !== -1) {
            this.countries[index] = updatedCountry;
            this.applyFilter(); // rafraîchit la table / grille
          }

          Swal.fire({
            title: 'Succès !',
            text: `Le pays a été ${action} avec succès.`,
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

  
 // Méthode pour rafraichir les données
  refreshData(): void {
  this.loadCountries(); // Recharge tous les pays
}
// Méthode pour changer le mode d’affichage
  toggleViewMode(): void {
    this.viewMode = this.viewMode === 'table' ? 'grid' : 'table';
  }

  // Retourne un drapeau emoji selon le nom du pays
  getCountryFlag(countryName: string): string {
    const flags: { [key: string]: string } = {
      France: '🇫🇷',
      Senegal: '🇸🇳',
      USA: '🇺🇸',
      Germany: '🇩🇪',
      // ajoute ici les pays que tu veux
    };
    return flags[countryName] || '🏳️';
  }
   // =======================
  // ✅ Méthodes pour la sélection
  // =======================
  isSelected(row: Country): boolean {
    return this.selection.isSelected(row);
  }

  toggleSelection(row: Country) {
    this.selection.toggle(row);
  }

  masterToggle() {
    this.isAllSelected() ? this.selection.clear() : this.selection.select(...this.filteredCountries);
  }

  isAllSelected(): boolean {
    return this.selection.selected.length === this.filteredCountries.length;
  }

  totalCount(): number {
    return this.filteredCountries.length;
  }

  // Méthodes pour les cards de statistiques 

/**
 * Retourne le nombre total de pays
 */
getTotalCountries(): number {
  return this.countries?.length || 0;
}

/**
 * Retourne le nombre de pays actifs
 */
getActiveCountries(): number {
  return this.countries?.filter(c => c.is_active)?.length || 0;
}

/**
 * Retourne le nombre de pays inactifs
 */
getInactiveCountries(): number {
  return this.countries?.filter(c => !c.is_active)?.length || 0;
}

/**
 * Calcule le pourcentage de pays actifs
 */
getActivePercentage(): number {
  const total = this.getTotalCountries();
  if (total === 0) return 0;
  return Math.round((this.getActiveCountries() / total) * 100);
}

/**
 * Retourne le nombre total d'utilisateurs dans tous les pays
 */
getTotalUsers(): number {
  return this.countries?.reduce((sum, country) => sum + (country.user_count || 0), 0) || 0;
}

/**
 * Calcule la moyenne d'utilisateurs par pays
 */
getAverageUsersPerCountry(): string {
  const total = this.getTotalCountries();
  if (total === 0) return '0';
  const average = this.getTotalUsers() / total;
  return average.toFixed(1);
}

/**
 * Retourne le nombre de nouveaux pays ajoutés ce mois
 * (basé sur created_at)
 */
getNewCountriesThisMonth(): number {
  if (!this.countries) return 0;
  
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  
  return this.countries.filter(country => {
    const createdAt = new Date((country.created_at ?? '') as string);
    return createdAt >= startOfMonth;
  }).length;
}

/**
 * Retourne le nombre de pays par statut (pour les filtres)
 */
getStatusCount(status: string): number {
  if (!this.countries) return 0;
  
  switch(status) {
    case 'active':
      return this.getActiveCountries();
    case 'inactive':
      return this.getInactiveCountries();
    default:
      return 0;
  }
}

/**
 * Optionnel: Retourne les 3 pays avec le plus d'utilisateurs
 */
getTopCountriesByUsers(): any[] {
  if (!this.countries) return [];
  
  return [...this.countries]
    .sort((a, b) => (b.user_count || 0) - (a.user_count || 0))
    .slice(0, 3);
}

/**
 * Optionnel: Retourne les pays sans utilisateurs
 */
getCountriesWithoutUsers(): number {
  return this.countries?.filter(c => !c.user_count || c.user_count === 0)?.length || 0;
}

}
