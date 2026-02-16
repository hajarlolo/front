import { HttpClient, HttpHeaders } from '@angular/common/http';
import { TranslateService } from '@ngx-translate/core';
import { Component, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { Router } from '@angular/router';
import { locale as english } from 'app/main/apps/user/i18N/en'
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { locale as français } from 'app/main/apps/user/i18N/fr'
import { locale as arabic } from 'app/main/apps/user/i18N/ar'
import { UserViewService } from 'app/main/apps/user/user-view/user-view.service';
import { CoreTranslationService } from '@core/services/translation.service';
import Swal from 'sweetalert2';
import { environment } from 'environments/environment';

@Component({
  selector: 'app-user-view',
  templateUrl: './user-view.component.html',
  styleUrls: ['./user-view.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class UserViewComponent implements OnInit, OnDestroy {
  // public
  public url = this.router.url;
  public lastValue;
  public data;

  // private
  private _unsubscribeAll: Subject<any>;

  /**
   * Constructor
   *
   * @param {Router} router
   * @param {UserViewService} _userViewService
   */
  constructor(private http: HttpClient, private translateService: TranslateService, private _coreTranslationService: CoreTranslationService, private router: Router, private _userViewService: UserViewService) {
    
    this._unsubscribeAll = new Subject();
    this.lastValue = this.url.substr(this.url.lastIndexOf('/') + 1);
    this._coreTranslationService.translate(arabic, français, english);
  }

  // Lifecycle Hooks
  // -----------------------------------------------------------------------------------------------------
  /**
   * On init
   */
  ngOnInit(): void {
    this._userViewService.onUserViewChanged.pipe(takeUntil(this._unsubscribeAll)).subscribe(response => {
      this.data = response;
    });
  }

  avatarImage
  private header = new HttpHeaders({ "content-type": "application/json" })
  user
  uploadImage(event: any) {
    if (event.target.files && event.target.files[0]) {
      let reader = new FileReader();

      reader.onload = (event: any) => {
        this.avatarImage = event.target.result;
        this.user = { id: this.data.id, username: this.data.username, fullname: this.data.fullname, email: this.data.email, avatar: this.avatarImage }
        // console.log(this.avatarImage);
        this.http.put(environment.apiUrl + '/edituser/' + this.data.appRoles[0].roleName, this.user, { headers: this.header }).subscribe(res => {
          Swal.fire({
            icon: 'success',
            title: this.translateService.instant("MENU.MSG3"),

            customClass: {
              confirmButton: 'btn btn-success'
            }
          })


        })
      };

      reader.readAsDataURL(event.target.files[0]);
    }
  }


  /**
   * On destroy
   */
  ngOnDestroy(): void {
    // Unsubscribe from all subscriptions
    this._unsubscribeAll.next();
    this._unsubscribeAll.complete();
  }
}
