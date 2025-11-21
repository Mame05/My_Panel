import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink, RouterModule } from '@angular/router';
import { City, Country, ReferenceDataService, Region } from 'shared-services/lib/reference-data/reference-data.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-countrie-detail',
  standalone:true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatIconModule,
    MatTableModule,
    MatTabsModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    RouterLink,
    RouterModule,
    MatDialogModule,
    MatTooltipModule
  ],
  templateUrl: './countrie-detail.html',
  styleUrl: './countrie-detail.scss'
})
export class CountrieDetail implements OnInit {
  country!: Country;
  regions: Region[] = [];
  cities: City[] = [];
  filteredCities: City[] = [];
  selectedRegionFilter: number | null = null;
  selectedTabIndex: number = 0;
  selectedRegionId: number | null = null;

  loadingRegions = false;
  loadingCities = false;

  constructor(
    private referenceDataService: ReferenceDataService,
    private route: ActivatedRoute,
    private router: Router,
    private dialog: MatDialog
  ) {}

  ngOnInit() {
    const countryId = Number(this.route.snapshot.paramMap.get('id'));
    this.referenceDataService.getCountryById(countryId).subscribe({
      next: (data) => {
        this.country = data;
        this.loadRegions();
        this.loadCities();
      },
      error: (err) => console.error(err)
    });
  }

  loadRegions() {
    this.loadingRegions = true;
    this.referenceDataService.getRegionsByCountry(this.country.id).subscribe({
      next: (data) => { this.regions = data; this.loadingRegions = false; },
      error: () => this.loadingRegions = false
    });
  }

  loadCities() {
    this.loadingCities = true;
    this.referenceDataService.getCitiesByCountry(this.country.id).subscribe({
      next: (data) => { this.cities = data; this.filteredCities = data; this.loadingCities = false; },
      error: () => this.loadingCities = false
    });
  }

  getRegionName(regionId: number): string {
    const region = this.regions.find(r => r.id === regionId);
    return region ? region.name : 'N/A';
  }

  getCityCountByRegion(regionId: number): number {
    return this.cities.filter(c => c.region_id === regionId).length;
  }

  selectRegion(region: Region) {
    this.selectedRegionFilter = region.id;
    this.filteredCities = this.cities.filter(c => c.region_id === region.id);
    this.selectedTabIndex = 1;
  }

  filterByRegion(regionId: number | null) {
    this.selectedRegionFilter = regionId;
    this.filteredCities = regionId ? this.cities.filter(c => c.region_id === regionId) : this.cities;
  }

  getPercentage(value: number, max: number): number {
    if (!value || max === 0) return 0;
    return Math.min((value / max) * 100, 100);
  }

  getCountryFlag(countryName: string): string {
    const flags: {[key:string]:string} = { France: '🇫🇷', Senegal: '🇸🇳', USA: '🇺🇸', Germany: '🇩🇪'};
    return flags[countryName] || '🏳️';
  }

  onTabChange(index: number) { this.selectedTabIndex = index; }

  editCountry(country: any) { 
    console.log('Modifier pays', country);
    // Naviguer vers le formulaire
    this.router.navigate(['reference-data/countries', country.id, 'edit']);
  }
  viewRegionCities(region: Region): void {
  // Exemple : navigation vers la page des villes d'une région
  console.log('Afficher les villes de la région :', region);

  // Si tu veux rediriger vers une page dédiée :
  // this.router.navigate(['/reference-data/regions', region.id, 'cities']);
}

// Ajouter une nouvelle région
  addRegion() {
    console.log('Ajouter une région');
    // Naviguer vers le formulaire
    this.router.navigate([`reference-data/countries/${this.country.id}/regions/create`]);
  }

  // Modifier une région
  editRegion(region: any) {
    console.log('Modifier pays', region);
    // Naviguer vers le formulaire
    this.router.navigate([`reference-data/countries/${this.country.id}/regions`, region.id, 'edit']);
  }

  // Supprimer une région
  deleteRegion(region: any) {
    Swal.fire({
    title: 'Supprimer la région ?',
    text: `Voulez-vous vraiment supprimer la région : ${region.name} ?`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Oui, supprimer',
    cancelButtonText: 'Annuler'
  }).then((result) => {
    if (result.isConfirmed) {

      this.referenceDataService.deleteRegion(region.id).subscribe({
        next: () => {
          Swal.fire({
            icon: 'success',
            title: 'Région supprimée',
            text: 'La région a été supprimée avec succès',
            timer: 2000,
            showConfirmButton: false
          });

          // Rafraîchir la liste sur la page actuelle
          this.loadRegions();  
        },
        error: (err) => {
          Swal.fire({
            icon: 'error',
            title: 'Erreur',
            text: err?.error?.message || 'Impossible de supprimer cette région.'
          });
        }
      });

    }
  });
    
  }

  // Ajouter une ville à une région
  addCityToRegion(region: any, event?: Event) {
    if (event) event.stopPropagation();
    const cityName = prompt(`Nom de la nouvelle ville pour la région ${region.name} :`);
    if (!cityName) return;
    const newCity: Partial<City> = { name: cityName, region_id: region.id, code: `C${Date.now()}` };
    this.referenceDataService.createCity(newCity as City).subscribe({
      next: (city) => { this.cities.push(city); this.filteredCities.push(city); },
      error: (err) => console.error(err)
    });
  }

  // Modifier une ville
  editCity(city: City) {
    const name = prompt('Modifier le nom de la ville :', city.name);
    if (!name) return;
    city.name = name;
    this.referenceDataService.updateCity(city.id, city).subscribe({
      next: (updated) => console.log('Ville mise à jour', updated),
      error: (err) => console.error(err)
    });
  }

  // Supprimer une ville
  deleteCity(city: City) {
    if (!confirm(`Supprimer la ville "${city.name}" ?`)) return;
    this.referenceDataService.deleteCity(city.id).subscribe({
      next: () => {
        this.cities = this.cities.filter(c => c.id !== city.id);
        this.filteredCities = this.filteredCities.filter(c => c.id !== city.id);
      },
      error: (err) => console.error(err)
    });
  }

   // Méthode pour sélectionner/désélectionner une région
  toggleSelectRegion(region: any) {
    if (this.selectedRegionId === region.id) {
      this.selectedRegionId = null; // Désélectionner
    } else {
      this.selectedRegionId = region.id; // Sélectionner
    }
  }


}
