import { Injectable } from '@angular/core';
import { Router, CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthenticationService } from 'app/auth/service';
import { User } from '../models';
import jwt_decode from 'jwt-decode'
import { Jwt } from '../models/jwt';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  /**
   *
   * @param {Router} _router
   * @param {AuthenticationService} _authenticationService
   */

  current: any

  constructor(private _router: Router, private _authenticationService: AuthenticationService) {


  }

  // canActivate
  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot) {
    const userStr = localStorage.getItem('User');
    if (userStr) {
      this.current = JSON.parse(userStr);
    }

    if (this.current) {
      // Strictly Use Permissions logic
      const userPermissions = this.current.permissions || [];

      // Check if route is restricted by permission
      if (route.data.permission) {
        const requiredPermissions = Array.isArray(route.data.permission)
          ? route.data.permission
          : [route.data.permission];

        const hasPermission = requiredPermissions.some(perm => userPermissions.includes(perm));

        if (!hasPermission) {
          this._router.navigate(['/pages/miscellaneous/not-authorized']);
          return false;
        }
      }

      // If no permission is required by the route, grant access if logged in
      return true;
    }

    // not logged in so redirect to login page with the return url
    this._router.navigate(['/pages/authentication/login-v2'], { queryParams: { returnUrl: state.url } });
    return false;
  }
}
