import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class GeoService {

  constructor(private http: HttpClient) {}

  // Appel à une API gratuite pour récupérer le pays depuis l'IP
  getUserCountry(): Observable<any> {
    return this.http.get('https://ipapi.co/json/');
  }
  
}
