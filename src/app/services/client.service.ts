import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Client } from '../models/app-models';
import { environment } from '../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class ClientService {
    private apiUrl = `${environment.apiUrl}/clients`;

    constructor(private http: HttpClient) { }

    getAllClients(): Observable<Client[]> {
        return this.http.get<Client[]>(this.apiUrl);
    }

    getClientById(id: number): Observable<Client> {
        return this.http.get<Client>(`${this.apiUrl}/${id}`);
    }

    createClient(client: Client): Observable<Client> {
        return this.http.post<Client>(this.apiUrl, client);
    }

    updateClient(id: number, client: Client): Observable<Client> {
        return this.http.put<Client>(`${this.apiUrl}/${id}`, client);
    }

    deleteClient(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }

    exportClients(format: 'pdf' | 'excel'): Observable<HttpResponse<Blob>> {
        // Backend enum parsing is usually uppercase (EXCEL/PDF), lowercase often returns 400.
        const normalizedFormat = format === 'excel' ? 'EXCEL' : 'PDF';

        const requestPluralQuery = (fmt: string) => this.http.get(`${this.apiUrl}/export`, {
            params: new HttpParams().set('format', fmt),
            responseType: 'blob',
            observe: 'response'
        });

        const singularClientApi = `${environment.apiUrl}/client`;
        const requestSingularQuery = (fmt: string) => this.http.get(`${singularClientApi}/export`, {
            params: new HttpParams().set('format', fmt),
            responseType: 'blob',
            observe: 'response'
        });

        // Only fallback when route shape is wrong (404/405), not on validation errors (400).
        return requestPluralQuery(normalizedFormat).pipe(
            catchError((error) => {
                if (error?.status === 404 || error?.status === 405) {
                    return requestSingularQuery(normalizedFormat);
                }
                return throwError(error);
            })
        );
    }
}
