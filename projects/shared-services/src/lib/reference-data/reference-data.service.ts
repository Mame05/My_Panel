// projects/shared-services/src/lib/reference-data/reference-data.service.ts

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of, shareReplay, tap } from 'rxjs';
import { environment } from '@env/admin';

export interface Country {
  id: number;
  code: string;
  name: string;
  short_name: string;
  is_active: boolean;
  flag?: string;
  user_count: number;

  created_at?: string;   
  updated_at?: string;
}

export interface Region {
  id: number;
  name: string;
  code: string;
  country_id: number;
  country?: Country;
  is_active: boolean;
}

export interface City {
  id: number;
  name: string;
  code: string;
  region_id: number;
  region?: Region;
  is_active: boolean;
}

export interface Category {
  id: number;
  key: string;
  name: string;
  icon: string;
  description?: string;
  color?: string;
  is_active?: boolean;
  sort_order?: number;
  _count?: { surveys: number };

  created_at?: string;   
  updated_at?: string;

}

export interface Profession {
  id: number;
  key: string;
  name: string;
  icon?: string;
  category?: any; // ou tu peux préciser le type si tu veux plus tard
  is_active: boolean;
  sort_order: number; 
  user_count?: number;

  created_at?: string;   
  updated_at?: string;
}

export interface EducationLevel {
  id: number;
  key: string;
  name: string;
  level_order: number;
  icon?: string;
  is_active?: boolean;
  sort_order: number;
  user_count?: number;

  created_at?: string;   
  updated_at?: string;  
  
}

// Interface pour les détails complets
export interface EducationLevelDetails extends EducationLevel {
  created_at?: string;
  updated_at?: string;
  level?: number; // Cas où l'API retourne "level" au lieu de "level_order"
  
}


@Injectable({
  providedIn: 'root'
})
export class ReferenceDataService {
  private readonly apiUrl = environment.apiUrl;

  // Cache les données référentielles
  private countries$?: Observable<Country[]>;
  private categories$?: Observable<Category[]>;
  private professions$?: Observable<Profession[]>;
  private educationLevels$?: Observable<EducationLevel[]>;

  constructor(private http: HttpClient) {}

  // ================================================================
  // PAYS
  // ================================================================

  getCountries(active?: boolean): Observable<Country[]> {
    if (!this.countries$ || active !== undefined) {
      // Préparer les paramètres
      let params = new HttpParams();
      if (active !== undefined) {
        params = params.set('active', active.toString());
      }

      this.countries$ = this.http.get<Country[]>(`${this.apiUrl}/countries`)
        .pipe(shareReplay(1));
    }
    return this.countries$;
  }

  getCountryById(id: number): Observable<Country> {
    return this.http.get<Country>(`${this.apiUrl}/countries/${id}`);
  }

  // CREATE
  addCountry(country: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/countries`, country).pipe(
    tap(() => this.countries$ = undefined)  // vide le cache
    );
  }

  // UPDATE
  updateCountry(id: number, country: any): Observable<any> {
    return this.http.patch(`${this.apiUrl}/countries/${id}`, country).pipe(
    tap(() => this.countries$ = undefined)
    );
  }

  // SUPRESSION
  deleteCountry(id: number) {
    return this.http.delete<void>(`${this.apiUrl}/countries/${id}`)
  }
  
  // DESACTIVATION
  toggleCountryStatus(id: number) {
  return this.http.patch<Country>(`${this.apiUrl}/countries/${id}/toggle-active`, {});
 }



  // ================================================================
  // RÉGIONS
  // ================================================================

  // Récupère la liste des région d'un pays
  getRegionsByCountry(countryId: number): Observable<Region[]> {
    return this.http.get<Region[]>(`${this.apiUrl}/countries/${countryId}/regions`);
  }

  // Récupérer toutes les régions
  getAllRegions(): Observable<Region[]> {
    return this.http.get<Region[]>(`${this.apiUrl}/regions`);
  }

   // Create une région
  createRegion(region: Partial<Region>): Observable<Region> {
  return this.http.post<Region>(`${this.apiUrl}/regions`, region);
}

  //Update une région
updateRegion(regionId: number, region: Partial<Region>): Observable<Region> {
  return this.http.patch<Region>(`${this.apiUrl}/regions/${regionId}`, region);
}

 //Delete une région
deleteRegion(regionId: number): Observable<void> {
  return this.http.delete<void>(`${this.apiUrl}/regions/${regionId}`);
}

// Activation / Désactivation d'une région
  toggleRegionStatus(id: number) {
  return this.http.patch<Region>(`${this.apiUrl}/regions/${id}/toggle-active`, {});
 }

 // Récupérer une région par son id
getRegionById(regionId: number): Observable<Region> {
  return this.http.get<Region>(`${this.apiUrl}/regions/${regionId}`);
}


  // ================================================================
  // VILLES
  // ================================================================

  // Toutes les villes d'une région donnée
  getCitiesByRegion(regionId: number): Observable<City[]> {
    return this.http.get<City[]>(`${this.apiUrl}/regions/${regionId}/cities`);
  }

  // Toutes les villes d'un pays donné
  getCitiesByCountry(countryId: number): Observable<City[]> {
    return this.http.get<City[]>(`${this.apiUrl}/countries/${countryId}/cities`);
  }

  // Toutes les villes 
  getCities(): Observable<City[]> {
  return this.http.get<City[]>(`${this.apiUrl}/cities`);
}

// Récupérer une ville par son id
getCityById(cityId: number) {
  return this.http.get<City>(`${this.apiUrl}/cities/${cityId}`);
}

// Activation / Désactivation d'une ville
  toggleCityStatus(id: number) {
  return this.http.patch<City>(`${this.apiUrl}/cities/${id}/toggle-active`, {});
 }


 // Create
  createCity(city: Partial<City>): Observable<City> {
  return this.http.post<City>(`${this.apiUrl}/cities`, city);
}

//Update
updateCity(cityId: number, city: Partial<City>): Observable<City> {
  return this.http.patch<City>(`${this.apiUrl}/cities/${cityId}`, city);
}

 //Delete
deleteCity(cityId: number): Observable<void> {
  return this.http.delete<void>(`${this.apiUrl}/cities/${cityId}`);
}
  

// ================================================================
// CATÉGORIES
// ================================================================

  // LISTE
  getCategories(): Observable<Category[]> {
    if (!this.categories$) {
      this.categories$ = this.http.get<Category[]>(`${this.apiUrl}/categories`)
        .pipe(shareReplay(1));
    }
    return this.categories$;
  }

  // DETAIL
  getCategoryById(id: number): Observable<Category> {
    return this.http.get<Category>(`${this.apiUrl}/categories/${id}`);
  }

  // AJOUTER
  createCategory(data: Partial<Category>): Observable<Category> {
    return this.http.post<Category>(`${this.apiUrl}/categories`, data).pipe(
    tap(() => this.categories$ = undefined)  // vide le cache
  );
  }

  // MODIFIER
  updateCategory(id: number, data: Partial<Category>): Observable<Category> {
    return this.http.patch<Category>(`${this.apiUrl}/categories/${id}`, data).pipe(
    tap(() => this.categories$ = undefined)  // vide le cache
  );
  }

  // SUPRESSION
  deleteCategory(id: number) {
    return this.http.delete<void>(`${this.apiUrl}/categories/${id}`);
  }
  
  // DESACTIVATION
  toggleCategoryStatus(id: number) {
  return this.http.patch<Category>(`${this.apiUrl}/categories/${id}/toggle-active`, {});
 }


  // ================================================================
  // PROFESSIONS
  // ================================================================
  
  // LISTE
  getProfessions(): Observable<Profession[]> {
    if (!this.professions$) {
      this.professions$ = this.http.get<Profession[]>(`${this.apiUrl}/professions`)
        .pipe(shareReplay(1));
    }
    return this.professions$;
  }

  // DETAILS
  getProfessionById(id: number): Observable<Profession> {
  return this.http.get<Profession>(`${this.apiUrl}/professions/${id}`);
 }

 // CREATE
 createProfession(profession: Partial<Profession>): Observable<Profession> {
  return this.http.post<Profession>(`${this.apiUrl}/professions`, profession).pipe(
    tap(() => this.professions$ = undefined)
  );
 }

 // UPDATE
 updateProfession(id: number, data: any): Observable<Profession> {
  return this.http.patch<Profession>(`${this.apiUrl}/professions/${id}`, data).pipe(
    tap(() => this.professions$ = undefined)
  );
 }

 // SUPRESSION
  deleteProfession(id: number) {
    return this.http.delete<void>(`${this.apiUrl}/professions/${id}`);
  }
  
  // DESACTIVATION
  toggleProfessionStatus(id: number) {
  return this.http.patch<Profession>(`${this.apiUrl}/professions/${id}/toggle-active`, {});
 }

  // ================================================================
  // NIVEAUX D'ÉDUCATION
  // ================================================================

  getEducationLevels(): Observable<EducationLevel[]> {
    if (!this.educationLevels$) {
      this.educationLevels$ = this.http.get<EducationLevel[]>(`${this.apiUrl}/education-levels`)
        .pipe(shareReplay(1));
    }
    return this.educationLevels$;
  }
  
  // DETAILS
  getEducationLevelById(id: number) {
  return this.http.get<EducationLevel>(`${this.apiUrl}/education-levels/${id}`);
}
  // CREATE
  createEducationLevel(data: Partial<EducationLevel>): Observable<EducationLevel> {
    return this.http.post<EducationLevel>(`${this.apiUrl}/education-levels`, data).pipe(
    tap(() => this.educationLevels$ = undefined)
  );
  }
  
   // UPDATE
  updateEducationLevel(id: number, data: Partial<EducationLevel>): Observable<EducationLevel> {
    return this.http.patch<EducationLevel>(`${this.apiUrl}/education-levels/${id}`, data).pipe(
    tap(() => this.educationLevels$ = undefined)
  );
 }

 // SUPRESSION
  deleteEducationLevel(id: number) {
    return this.http.delete<void>(`${this.apiUrl}/education-levels/${id}`);
  }
  
  // DESACTIVATION
  toggleEducationLevelStatus(id: number) {
  return this.http.patch<EducationLevel>(`${this.apiUrl}/education-levels/${id}/toggle-active`, {});
 }


  // ================================================================
  // CACHE INVALIDATION
  // ================================================================

  clearCache() {
    this.countries$ = undefined;
    this.categories$ = undefined;
    this.professions$ = undefined;
    this.educationLevels$ = undefined;
  }


}
