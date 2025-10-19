import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Nivel } from '../models/nivel.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class NivelService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/niveles`;

  /**
   * Obtener todos los niveles
   */
  getNiveles(): Observable<Nivel[]> {
    return this.http.get<Nivel[]>(this.apiUrl);
  }

  /**
   * Obtener un nivel por ID
   */
  getNivel(id: number): Observable<Nivel> {
    return this.http.get<Nivel>(`${this.apiUrl}/${id}`);
  }
}
