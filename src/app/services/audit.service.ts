import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { environment } from 'environments/environment';
import { Observable } from 'rxjs';
import { AuditLog } from 'app/models/app-models';

@Injectable({
    providedIn: 'root'
})
export class AuditService {
    private apiUrl = `${environment.apiUrl}/audit`;

    constructor(private http: HttpClient) { }

    getAllLogs(): Observable<AuditLog[]> {
        return this.http.get<AuditLog[]>(this.apiUrl);
    }

    getLogsByEntity(type: string, id: number): Observable<AuditLog[]> {
        return this.http.get<AuditLog[]>(`${this.apiUrl}/${type}/${id}`);
    }

    exportLogs(format: 'pdf' | 'excel', filters?: {
        entity?: string;
        action?: string;
        search?: string;
        fromDate?: string;
        toDate?: string;
    }): Observable<HttpResponse<Blob>> {
        let params = new HttpParams();

        if (filters?.entity && filters.entity !== 'ALL') {
            params = params.set('entity', filters.entity);
        }

        if (filters?.action && filters.action !== 'all') {
            params = params.set('action', filters.action);
        }
        if (filters?.search) {
            params = params.set('search', filters.search);
        }
        if (filters?.fromDate) {
            params = params.set('fromDate', filters.fromDate);
        }
        if (filters?.toDate) {
            params = params.set('toDate', filters.toDate);
        }

        const endpoint = format === 'pdf' ? `${this.apiUrl}/export/pdf` : `${this.apiUrl}/export/excel`;

        return this.http.get(endpoint, {
            params,
            responseType: 'blob',
            observe: 'response'
        });
    }
}
