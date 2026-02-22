import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';

export interface Permission {
    id?: number;
    name: string;
    description?: string;
}

export interface Role {
    id?: number;
    name: string;
    permissions: Permission[];
    userCount?: number;
}

export interface RoleRequest {
    name: string;
    permissions: string[]; // Array of permission names
}

@Injectable({
    providedIn: 'root'
})
export class RoleService {
    private apiUrl = `${environment.apiUrl}/roles`;

    constructor(private http: HttpClient) { }

    getAllRoles(): Observable<Role[]> {
        return this.http.get<Role[]>(this.apiUrl);
    }

    getAllPermissions(): Observable<Permission[]> {
        return this.http.get<Permission[]>(`${this.apiUrl}/permissions`);
    }

    createRole(request: RoleRequest): Observable<Role> {
        return this.http.post<Role>(this.apiUrl, request);
    }

    updateRole(id: number, request: RoleRequest): Observable<Role> {
        return this.http.put<Role>(`${this.apiUrl}/${id}`, request);
    }

    deleteRole(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }
}
