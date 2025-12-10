import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@env/admin';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AdminNewsService {

  private apiUrl = `${environment.apiUrl}/admin/news`;

  constructor(private http: HttpClient) {}

  // 📊 STATISTIQUES GLOBALES
  getStats(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/stats`);
  }

  // 📈 TENDANCES (articles / likes / commentaires)
  getTrends(days: number): Observable<any> {
    const params = new HttpParams().set('days', days.toString());

    return this.http.get<any>(`${this.apiUrl}/trends`, { params });
  }
  
}
