import { Injectable } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { HttpRequest, HttpHandler, HttpEvent, HttpInterceptor, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, filter, map, switchMap } from 'rxjs/operators';

import { AuthenticationService } from 'app/auth/service';
import { environment } from 'environments/environment';
import { Token } from '../models/token';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  /**
   * @param {Router} _router
   * @param {AuthenticationService} _authenticationService
   */
  link: Array<string>
  returnUrl
  once = 0;
  constructor(private _router: Router, private _authenticationService: AuthenticationService) { }

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(request).pipe(
      catchError((error: any) => {
        if (
          error instanceof HttpErrorResponse &&
          !request.url.includes('login') &&
          error.status == 401
        ) {

          return this.handle401Error(request, next);
        }
        else {
          if (error.status == 403) {
            this._authenticationService.logout();
            return this.handle401Error(request, next);
          } else {
            return throwError(error);
          }
        }
      }))
  }

  private handle401Error(request: HttpRequest<any>, next: HttpHandler) {
    if (localStorage.getItem("accessToken")) {

      return this._authenticationService.refreshtoken().pipe(
        map(token => {


          localStorage.setItem("User", JSON.stringify(token["user"]))

          let tok = token as Token
          if (tok.accessToken && tok.refreshToken) {
            localStorage.setItem("accessToken", JSON.stringify(tok.accessToken))
            localStorage.setItem("refreshToken", JSON.stringify(tok.refreshToken))
          }


          if (this.once == 0) {
            this.returnUrl = this._router.url
          }


          this._router.navigate([this.returnUrl]);

          request = request.clone({
            setHeaders: {
              Authorization: `Bearer ${JSON.parse(localStorage.getItem("accessToken"))}`
            }
          })

        }),
        switchMap(() => {
          return next.handle(request);
        }),
      );
    }
    return next.handle(request);
  }

}
