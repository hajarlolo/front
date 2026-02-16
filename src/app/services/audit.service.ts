import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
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
}
