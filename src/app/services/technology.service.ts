import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { Technology } from '../models/app-models';

@Injectable({
    providedIn: 'root'
})
export class TechnologyService {
    private apiUrl = `${environment.apiUrl}/technologies`;

    constructor(private http: HttpClient) { }

    getAll(): Observable<Technology[]> {
        return this.http.get<Technology[]>(this.apiUrl);
    }

    getById(id: number): Observable<Technology> {
        return this.http.get<Technology>(`${this.apiUrl}/${id}`);
    }

    create(technology: Technology): Observable<Technology> {
        return this.http.post<Technology>(this.apiUrl, technology);
    }

    update(id: number, technology: Technology): Observable<Technology> {
        return this.http.put<Technology>(`${this.apiUrl}/${id}`, technology);
    }

    toggleStatus(id: number, disponible: boolean): Observable<Technology> {
        return this.http.patch<Technology>(`${this.apiUrl}/${id}/status?disponible=${disponible}`, {});
    }

    delete(id: number): Observable<any> {
        return this.http.delete<any>(`${this.apiUrl}/${id}`);
    }
}
