import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, OnInit, ViewEncapsulation } from '@angular/core';

import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import jwt_decode from 'jwt-decode'

import { CoreMenuService } from '@core/components/core-menu/core-menu.service';
import { Jwt } from 'app/auth/models/jwt';
import { AuthenticationService } from 'app/auth/service/authentication.service';

@Component({
  selector: '[core-menu]',
  templateUrl: './core-menu.component.html',
  styleUrls: ['./core-menu.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CoreMenuComponent implements OnInit {
  currentUser: any;

  @Input()
  layout = 'vertical';

  @Input()
  menu: any;

  // Private
  private _unsubscribeAll: Subject<any>;

  /**
   *
   * @param {ChangeDetectorRef} _changeDetectorRef
   * @param {CoreMenuService} _coreMenuService
   */
  constructor(
    private _changeDetectorRef: ChangeDetectorRef,
    private _coreMenuService: CoreMenuService,
    private _authService: AuthenticationService
  ) {
    this._unsubscribeAll = new Subject();
  }

  ngOnInit(): void {
    this.menu = this.menu || this._coreMenuService.getCurrentMenu();

    // Re-subscribe to user changes to update menu visibility
    this._authService.currentUser.pipe(takeUntil(this._unsubscribeAll)).subscribe(user => {
      this.currentUser = user;
      this._changeDetectorRef.markForCheck();
    });

    this._coreMenuService.onMenuChanged.pipe(takeUntil(this._unsubscribeAll)).subscribe(() => {
      this.menu = this._coreMenuService.getCurrentMenu();
      this._changeDetectorRef.markForCheck();
    });
  }

  public hasPermission(item: any): boolean {
    if (!this.currentUser) return false;

    // Strict Permission-based logic:
    // If the item has permissions defined, the user MUST have at least one of them.
    if (item.permissions && item.permissions.length > 0) {
      const userPermissions = this.currentUser.permissions || [];
      return item.permissions.some(p => userPermissions.includes(p));
    }

    // Special Case: Profile / Public items with no specific permission restriction
    // However, if the "Golden Rule" is strict, everything should ideally have a permission.
    // For now, if no permission is specified, we check if it's a section or a child.
    // If it's a section, we show it only if at least one of its children is authorized.
    if (item.type === 'section' && item.children) {
      return item.children.some(child => this.hasPermission(child));
    }

    // Default to true for items without permissions (like Logout or public links)
    // unless the USER wants we strictly hide everything without a permission.
    return true;
  }
}

