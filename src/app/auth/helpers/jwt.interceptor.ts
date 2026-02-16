import { Injectable } from '@angular/core';
import { HttpRequest, HttpHandler, HttpEvent, HttpInterceptor, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';

import { environment } from 'environments/environment';
import { AuthenticationService } from 'app/auth/service';
import { User } from '../models';
import { Jwt } from '../models/jwt';
import { Token } from '../models/token';
import { catchError, map, switchMap } from 'rxjs/operators';
import { Router } from '@angular/router';
@Injectable()
export class JwtInterceptor implements HttpInterceptor {
  /**
   *
   * @param {AuthenticationService} _authenticationService
   */
  constructor(private _authenticationService: AuthenticationService, private router: Router) { }

  /**
   * Add auth header with jwt if user is logged in and request is to api url
   * @param request
   * @param next
   */
  date: number
  check: boolean = false
  db: number
  current: Jwt
  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const isLoggedIn = JSON.parse(localStorage.getItem("accessToken")) ? true : false;
    if (isLoggedIn) {
      request = request.clone({
        setHeaders: {
          'X-Requested-With': 'XMLHttpRequest',
          Authorization: `Bearer ${JSON.parse(localStorage.getItem("accessToken"))}`
        }
      })
    }

    return next.handle(request)
  }
}