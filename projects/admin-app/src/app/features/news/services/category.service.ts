import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@env/admin';
import { Observable } from 'rxjs';

export interface Category {
  slug: string;
  name: string;
  
}

@Injectable({
  providedIn: 'root'
})
export class CategoryService {

  private readonly apiUrl = environment.apiUrl;
  
  constructor(private http: HttpClient) {}

  getCategories(): Observable<{ success: boolean; data: Category[] }> {
    return this.http.get<{ success: boolean; data: Category[] }>(`${this.apiUrl}/news/categories`);
  }
  
}
