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
  getStatusCount(status: string): number {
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

  deleteEducationLevel(level: EducationLevel) {
    console.log('Supprimer niveau', level);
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

}
