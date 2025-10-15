import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { Country, City, ReferenceDataService, Region } from 'shared-services/lib/reference-data/reference-data.service';

@Component({
  selector: 'app-countrie-detail-dialog',
  imports: [
    CommonModule,
    MatDialogModule,
    MatTabsModule,
    MatTableModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatCardModule,
    MatChipsModule
  ],
  templateUrl: './countrie-detail-dialog.html',
  styleUrl: './countrie-detail-dialog.scss'
})
export class CountrieDetailDialog implements OnInit {
 country: Country;
 regions: Region[] = [];
  cities: City[] = [];
  loadingRegions = false;
  loadingCities = false;
  filteredCities: any[] = [];
  selectedRegionFilter: number | null = null;

   // 🔥 Ajoute cette ligne
  selectedRegion: Region | null = null;
   // 🔥 Ajoute ceci
  selectedTabIndex: number = 0;


  regionColumns = ['id', 'code', 'name', 'actions'];
  cityColumns = ['id', 'code', 'name', 'region'];

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { country: Country },
    private dialogRef: MatDialogRef<CountrieDetailDialog>,
    private referenceDataService: ReferenceDataService
  ) {
    this.country = data.country;
  }

  ngOnInit() {
    this.loadRegions();
    this.loadCities();
  }

  loadRegions() {
    this.loadingRegions = true;
    this.referenceDataService.getRegionsByCountry(this.country.id).subscribe({
      next: (data) => {
        this.regions = data;
        this.loadingRegions = false;
      },
      error: (err) => {
        console.error('Erreur chargement régions:', err);
        this.loadingRegions = false;
      }
    });
  }

  loadCities() {
    this.loadingCities = true;
    this.referenceDataService.getCitiesByCountry(this.country.id).subscribe({
      next: (data) => {
        this.cities = data;
        this.loadingCities = false;
      },
      error: (err) => {
        console.error('Erreur chargement villes:', err);
        this.loadingCities = false;
      }
    });
  }

  getRegionName(regionId: number): string {
    const region = this.regions.find(r => r.id === regionId);
    return region ? region.name : 'N/A';
  }

  viewRegionCities(region: Region) {
    // Filtrer les villes par région sélectionnée
    console.log('Afficher villes de la région:', region);
  }

  editCountry() {
    this.dialogRef.close({ action: 'edit', country: this.country });
  }

  getCountryFlag(countryName: string): string {
    const flags: { [key: string]: string } = {
      France: '🇫🇷',
      Senegal: '🇸🇳',
      USA: '🇺🇸',
      Germany: '🇩🇪',
    };
    return flags[countryName] || '🏳️';
  }

  filterByRegion(regionId: number | null) {
  this.selectedRegionFilter = regionId;

  if (!regionId) {
    this.filteredCities = this.cities; // affiche toutes les villes
  } else {
    this.filteredCities = this.cities.filter(city => city.region_id === regionId);
  }
}
getCityCountByRegion(regionId: number): number {
  if (!this.cities || this.cities.length === 0) {
    return 0;
  }

  return this.cities.filter(city => city.region_id === regionId).length;
}
selectRegion(region: Region): void {
  this.selectedRegion = region;
  this.selectedRegionFilter = region.id;
  this.filteredCities = this.cities.filter(city => city.region_id === region.id);
}
 onTabChange(index: number): void {
    this.selectedTabIndex = index;
    console.log('Changement d’onglet :', index);
  }
  getPercentage(value: number, max: number): number {
  if (!value || max === 0) {
    return 0;
  }
  const percentage = (value / max) * 100;
  return Math.min(percentage, 100); // pour ne jamais dépasser 100%
}




}
