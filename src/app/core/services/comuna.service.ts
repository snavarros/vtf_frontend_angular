import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Comuna } from '../models/comuna.model';

@Injectable({
  providedIn: 'root'
})
export class ComunaService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/comunas`;

  getComunas(): Observable<Comuna[]> {
    return this.http.get<Comuna[]>(this.apiUrl);
  }

  getComuna(id: number): Observable<Comuna> {
    return this.http.get<Comuna>(`${this.apiUrl}/${id}`);
  }
}
