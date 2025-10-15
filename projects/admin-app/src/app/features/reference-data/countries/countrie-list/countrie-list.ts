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
import { MatDialog } from '@angular/material/dialog';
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
import { CountrieDetailDialog } from '../countrie-detail-dialog/countrie-detail-dialog';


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
             MatButtonToggleModule],
  templateUrl: './countrie-list.html',
  styleUrl: './countrie-list.scss'
})
export class CountrieList implements OnInit {
  countries: Country[] = [];
  isLoading = false;
  errorMessage = '';
  filteredCountries: Country[] = [];
  dataSource = new MatTableDataSource<Country>([]);
  displayedColumns: string[] = ['select', 'id', 'code', 'name', 'short_name', 'is_active', 'user_count', 'actions'];
  viewMode: 'table' | 'grid' = 'table'; // 👈 mode par défaut (tableau ou grille)

  searchText: string = '';
  statusFilter: string = '';
  filterPresets: any;
  columns = {
  select: true,
  id: true,
  code: true,
  name: true,
  short_name: true,
  is_active: true,
  user_count: true,
  actions: true
};

  // ✅ SelectionModel pour la sélection des lignes
  selection = new SelectionModel<Country>(true, []); // true = multi-select

  constructor(private referenceDataService: ReferenceDataService, private dialog: MatDialog) {}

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
  getStatusCount(status: string): number {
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

  addCountry() {
    // Logique pour ajouter un pays
    console.log('Ajouter un pays');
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

  // ✅ MÉTHODE MODIFIÉE : Ouvre le dialog avec les régions et villes
  viewCountry(country: Country) {
    const dialogRef = this.dialog.open(CountrieDetailDialog, {
      width: '900px',
      maxHeight: '90vh',
      data: { country },
      panelClass: 'country-details-dialog'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result?.action === 'edit') {
        this.editCountry(result.country);
      }
    });
  }

  editCountry(country: any) {
    console.log('Modifier pays', country);
  }

  deleteCountry(country: any) {
    console.log('Supprimer pays', country);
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
  


}
