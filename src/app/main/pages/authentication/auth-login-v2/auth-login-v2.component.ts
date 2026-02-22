import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { UntypedFormBuilder, UntypedFormGroup, Validators } from '@angular/forms';
import { first, takeUntil } from 'rxjs/operators';
import { Subject } from 'rxjs';
import { Router } from '@angular/router'
import { CoreConfigService } from '@core/services/config.service';
import { AuthenticationService } from 'app/auth/service';
import { CoreTranslationService } from '@core/services/translation.service';
import { locale as français } from 'app/main/pages/i18n/fr';
import { locale as arabic } from 'app/main/pages/i18n/ar';
import { locale as english } from 'app/main/pages/i18n/en';
import { TranslateService } from '@ngx-translate/core';
import { AnimationOptions } from 'ngx-lottie';
import { AnimationItem } from 'ngx-lottie/src/symbols';
import { environment } from 'environments/environment';


@Component({
  selector: 'app-auth-login-v2',
  templateUrl: './auth-login-v2.component.html',
  styleUrls: ['./auth-login-v2.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class AuthLoginV2Component implements OnInit {
  //  Public
  public coreConfig: any;
  public loginForm: UntypedFormGroup;
  public loading = false;
  public submitted = false;
  public returnUrl: string;
  public error = '';
  public passwordTextType: boolean;


  // Private
  private _unsubscribeAll: Subject<any>;

  /**
   * Constructor
   *
   * @param {CoreConfigService} _coreConfigService
   */
  constructor(
    private _coreConfigService: CoreConfigService,
    private _formBuilder: UntypedFormBuilder,
    private _route: ActivatedRoute,
    private _router: Router,
    private _authenticationService: AuthenticationService,
    private _coreTranslationService: CoreTranslationService,
    private translateService: TranslateService
  ) {
    this._unsubscribeAll = new Subject();

    // Configure the layout
    this._coreConfigService.config = {
      layout: {
        navbar: {
          hidden: true
        },
        menu: {
          hidden: true
        },
        footer: {
          hidden: true
        },
        customizer: false,
        enableLocalStorage: false
      }
    };
    this._coreTranslationService.translate(français, arabic, english)
  }



  animationCreated(animationItem: AnimationItem): void {
    // console.log(animationItem);
  }

  // convenience getter for easy access to form fields
  get f() {
    return this.loginForm.controls;
  }

  /**
   * Toggle password
   */
  togglePasswordTextType() {
    this.passwordTextType = !this.passwordTextType;
  }

  onSubmit() {
    this.submitted = true;

    // stop here if form is invalid
    if (this.loginForm.invalid) {
      return;
    }
    // Login
    this.loading = true;

    this._authenticationService.login(this.loginForm.value)
      .subscribe(
        user => {
          if (user && user.token) {
            // The user object is already stored in localStorage by the service
            // Just need to handle redirection

            // Default fallback
            this.returnUrl = '/dashboards';

            // Check permissions to determine landing page
            const perms = user.permissions || [];

            if (user.role === 'ADMIN' || perms.includes('dashboard:read')) {
              this.returnUrl = '/dashboards';
            } else if (perms.includes('client:read')) {
              this.returnUrl = '/clients';
            } else if (perms.includes('subscription:read')) {
              this.returnUrl = '/abonnements';
            } else if (perms.includes('offer:read')) {
              this.returnUrl = '/offres';
            } else if (perms.includes('technology:read')) {
              this.returnUrl = '/technologies';
            } else if (perms.includes('user:read')) {
              this.returnUrl = '/parametres';
            }

            this._router.navigate([this.returnUrl]);
          } else {
            this.error = "Token non reçu du serveur";
            this.loading = false;
          }
        },
        error => {
          console.error('Login error', error);
          if (error.status === 403) {
            this.error = this.translateService.instant('LOGIN.FORBIDDEN');
          } else if (error.status === 401) {
            this.error = this.translateService.instant('LOGIN.UNAUTHORIZED');
          } else {
            this.error = this.translateService.instant('LOGIN.ERRORMESG');
          }
          this.loading = false;
        }
      );
  }

  // Lifecycle Hooks
  // -----------------------------------------------------------------------------------------------------

  /**
   * On init
   */
  currentUser
  ngOnInit(): void {
    this.loginForm = this._formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });

    // get return url from route parameters or default to '/'
    this.returnUrl = this._route.snapshot.queryParams['returnUrl'] || '/';

    // Subscribe to config changes
    this._coreConfigService.config.pipe(takeUntil(this._unsubscribeAll)).subscribe(config => {
      this.coreConfig = config;
    });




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
