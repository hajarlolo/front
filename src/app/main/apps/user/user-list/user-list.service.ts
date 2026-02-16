import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'environments/environment';
import { Observable } from 'rxjs';
import { UserProfile } from 'app/models/app-models';

@Injectable({
  providedIn: 'root'
})
export class UserListService {

  constructor(private http: HttpClient) { }

  getAllUsers(): Observable<UserProfile[]> {
    return this.http.get<UserProfile[]>(`${environment.apiUrl}/users`);
  }

  getRoles(): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/roles`);
  }

  getUser(id: number): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${environment.apiUrl}/users/${id}`);
  }

  add(user: any): Observable<any> {
    return this.http.post(`${environment.apiUrl}/users`, user);
  }

  update(id: number, user: UserProfile): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${environment.apiUrl}/users/${id}`, user);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/users/${id}`);
  }

  // Simulate lock by disabling user
  lock(id: number, user: UserProfile): Observable<UserProfile> {
    // Toggle enabled status
    const updatedUser = { ...user, enabled: !user.enabled };
    return this.http.put<UserProfile>(`${environment.apiUrl}/users/${id}`, updatedUser);
  }

  updateSelfProfile(user: UserProfile): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${environment.apiUrl}/users/profile`, user);
  }

  updatePassword(data: any): Observable<void> {
    return this.http.post<void>(`${environment.apiUrl}/users/updatepass`, data);
  }
}
