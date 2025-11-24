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
      next: (data) => { 
        this.cities = data; 
        this.filteredCities = data; 
        this.loadingCities = false; 

        console.log("Villes chargées :", this.cities);
        console.log(JSON.stringify(this.cities[0], null, 2));
      },
      error: () => this.loadingCities = false
    });
  }

  getRegionName(regionId: number | undefined): string {
    if (!regionId) return 'N/A';
    const region = this.regions.find(r => r.id === regionId);
    return region ? region.name : 'N/A';
  }

  getCityCountByRegion(regionId: number): number {
    return this.cities.filter(c => c.region?.id === regionId).length;
  }

  selectRegion(region: Region) {
    this.selectedRegionFilter = region.id;
    this.filteredCities = this.cities.filter(c => c.region?.id === region.id);
    this.selectedTabIndex = 1;
  }

  filterByRegion(regionId: number | null) {
    this.selectedRegionFilter = regionId;
    this.filteredCities = regionId 
      ? this.cities.filter(c => c.region?.id === regionId) 
      : this.cities;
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
    cancelButtonText: 'Annuler',
    cancelButtonColor: '#d33'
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
        error: (error) => {
          Swal.close(); // Fermer le loader

          if (error.status === 400) {
          Swal.fire({
            title: 'Impossible de supprimer cette région',
            html: `
              <p>Elle contient des villes donc elle ne peux pas être supprimé.</p>
              <p>Vous pouvez la désactiver à la place.</p>
            `,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Oui, désactiver',
            cancelButtonText: 'Annuler',
            cancelButtonColor: '#d33'
          }).then((res) => {
            if (res.isConfirmed) {
              // Appeler la méthode pour désactiver la région
              this.toggleRegionStatus(region);
            }
          });
        } else if (error.status === 404) {
          Swal.fire({
            title: 'Introuvable',
            text: "La région n'existe plus.",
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

  // Méthode pour désactiver/activer la région
toggleRegionStatus(region: Region) {
  const action = region.is_active ? 'désactiver' : 'activer';
  
    Swal.fire({
      title: `${action.charAt(0).toUpperCase() + action.slice(1)} cette région ?`,
      html: `Voulez-vous vraiment <strong>${action}</strong> <strong>${region.name}</strong> ?`,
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
  
        this.referenceDataService.toggleRegionStatus(region.id).subscribe({
          next: (updatedRegion) => {
            // Met à jour de la région dans la liste
            const index = this.regions.findIndex(c => c.id === region.id);
            if (index !== -1) {
              this.regions[index] = updatedRegion;
              //this.applyFilter(); // rafraîchit la table / grille
            }
  
            Swal.fire({
              title: 'Succès !',
              text: `La région a été ${action} avec succées.`,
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

  // Ajouter une ville à une région
  addCityToRegion(region: any) {
    console.log('Ajouter une ville');
    // Naviguer vers le formulaire
    this.router.navigate([`reference-data/countries/${this.country.id}/regions/${region.id}/cities/create`]);
    
  }

  // Modifier une ville
  editCity(city: City) {
     // Naviguer vers le formulaire
    this.router.navigate([`reference-data/countries/${this.country.id}/regions/${city.region?.id}/cities`, city.id, `edit`]);
  }

  // Supprimer une ville
  deleteCity(city: any) {
    Swal.fire({
    title: 'Supprimer la ville ?',
    text: `Voulez-vous vraiment supprimer la ville : ${city.name} ?`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Oui, supprimer',
    cancelButtonText: 'Annuler',
    cancelButtonColor: '#d33'
  }).then((result) => {
    if (result.isConfirmed) {
    this.referenceDataService.deleteCity(city.id).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: 'Vile supprimée',
          text: 'La ville a été supprimée avec succès',
          timer: 2000,
          showConfirmButton: false
          });
        this.cities = this.cities.filter(c => c.id !== city.id);
        this.filteredCities = this.filteredCities.filter(c => c.id !== city.id);
      },
      error: (error) => {
        Swal.close(); // Fermer le loader

        if (error.status === 400) {
        Swal.fire({
          title: 'Impossible de supprimer cette ville',
            html: `
              <p>Elle contient des données(Utilisateurs) associées donc elle ne peux pas être supprimé.</p>
              <p>Vous pouvez la désactiver à la place.</p>
            `,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Oui, désactiver',
            cancelButtonText: 'Annuler',
            cancelButtonColor: '#d33'
          }).then((res) => {
            if (res.isConfirmed) {
              // Appeler la méthode pour désactiver la ville
              this.toggleCityStatus(city);
            }
          });
        } else if (error.status === 404) {
          Swal.fire({
            title: 'Introuvable',
            text: "La ville n'existe plus.",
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

  // Méthode pour désactiver/activer la région
toggleCityStatus(city: City) {
  const action = city.is_active ? 'désactiver' : 'activer';
  
    Swal.fire({
      title: `${action.charAt(0).toUpperCase() + action.slice(1)} cette ville ?`,
      html: `Voulez-vous vraiment <strong>${action}</strong> <strong>${city.name}</strong> ?`,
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
  
        this.referenceDataService.toggleCityStatus(city.id).subscribe({
          next: (updatedCity) => {
            // Met à jour de la ville dans la liste principale
            const mainIndex = this.cities.findIndex(c => c.id === updatedCity.id);
            if (mainIndex !== -1) {
              this.cities[mainIndex] = updatedCity;
            }

            /** 🔥 2️⃣ Mise à jour de la ville dans `filteredCities` si filtrage actif */
            const filteredIndex = this.filteredCities.findIndex(c => c.id === updatedCity.id);
            if (filteredIndex !== -1) {
              this.filteredCities[filteredIndex] = updatedCity;
            }

            /** 🔥 3️⃣ Recalcul du filtre si une région est sélectionnée */
            if (this.selectedRegionFilter) {
              this.filteredCities = this.cities.filter(
                c => c.region?.id === this.selectedRegionFilter
              );
            } else {
              this.filteredCities = [...this.cities];
            }
  
            Swal.fire({
              title: 'Succès !',
              text: `La ville a été ${action} avec succées.`,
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


   // Méthode pour sélectionner/désélectionner une région
  toggleSelectRegion(region: any) {
    if (this.selectedRegionId === region.id) {
      this.selectedRegionId = null; // Désélectionner
    } else {
      this.selectedRegionId = region.id; // Sélectionner
    }
  }


}
