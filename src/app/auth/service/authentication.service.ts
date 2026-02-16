import { Injectable, OnInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'environments/environment';
import { User, Role } from 'app/auth/models';
import { ToastrService } from 'ngx-toastr';
import { Token } from '../models/token';

//import jwt_decode from 'jwt-decode'
//import { JWT } from '../models/jwt';
@Injectable({ providedIn: 'root' })
export class AuthenticationService {



  private currentUserSubject: BehaviorSubject<User>;
  public currentUser: Observable<User>;
  public currentUrl: String;
  constructor(private http: HttpClient) {

    this.currentUserSubject = new BehaviorSubject<User>(JSON.parse(`${localStorage.getItem("User")}`));
    this.currentUser = this.currentUserSubject.asObservable();
  }

  public refreshtoken() {
    let options = {
      headers: new HttpHeaders().set('Content-Type', 'application/json')
    };
    let refreshToken = {
      refreshToken: JSON.parse(localStorage.getItem('refreshToken'))
    }
    return this.http.post(`${environment.basicUrl}/auth/refreshtoken`, refreshToken, options)
  }

  // getter: currentUserValue
  public currentUserValueN() {
    return this.http.get<User>(`${environment.apiUrl}/users/profile`)
  }





  logout() {
    localStorage.removeItem("accessToken")
    localStorage.removeItem("refreshToken")
    localStorage.removeItem("User")
  }




  public get currentUserValue(): User {
    return this.currentUserSubject.value;
  }

  loggedIn() {
    return !!localStorage.getItem('User');
  }
  getClientIp(): Promise<string> {
    return this.http.get<string>(environment.basicUrl + '/auth/get-client-ip', { responseType: 'text' as 'json' }).toPromise();
  }


  public login(form) {
    let options = {
      headers: new HttpHeaders().set('Content-Type', 'application/json')
    };
    return this.http.post(environment.apiUrl + '/auth/login', form, options).pipe(
      map((user: any) => {
        // store user details and jwt token in local storage to keep user logged in between page refreshes
        if (user && user.token) {
          // Keep the raw role from backend (ADMIN, USER, CLIENT)
          // We also keep appRoles for compatibility with any legacy theme logic if needed
          const mappedUser = {
            ...user,
            username: user.email,
            avatar: user.photo,
            fullname: user.firstName + ' ' + user.lastName,
            appRoles: [{ roleName: user.role }], // Keep raw role
            permissions: user.permissions || []
          };
          localStorage.setItem('User', JSON.stringify(mappedUser));
          localStorage.setItem('accessToken', JSON.stringify(user.token));
          this.currentUserSubject.next(mappedUser);
          return mappedUser;
        }
        return user;
      })
    );
  }

  public updateCurrentUser(user: any) {
    const current = this.currentUserSubject.value;
    const updated = { ...current, ...user };
    localStorage.setItem('User', JSON.stringify(updated));
    this.currentUserSubject.next(updated);
  }
}
