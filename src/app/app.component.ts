import { Component, Inject, OnDestroy, OnInit, ElementRef, Renderer2 } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Title } from '@angular/platform-browser';

import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { TranslateService } from '@ngx-translate/core';
import * as Waves from 'node-waves';

import { CoreMenuService } from '@core/components/core-menu/core-menu.service';
import { CoreSidebarService } from '@core/components/core-sidebar/core-sidebar.service';
import { CoreConfigService } from '@core/services/config.service';
import { CoreLoadingScreenService } from '@core/services/loading-screen.service';
import { CoreTranslationService } from '@core/services/translation.service';

import { menu } from 'app/menu/menu';
import { locale as menuArabic } from 'app/menu/i18n/ar';
import { locale as menuFrench } from 'app/menu/i18n/fr';
import { locale as menuEnglish } from 'app/menu/i18n/en';
import { AuthenticationService } from 'app/auth/service/authentication.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit, OnDestroy {
  coreConfig: any;
  menu: any;
  defaultLanguage: 'fr'; // This language will be used as a fallback when a translation isn't found in the current language
  appLanguage: 'fr'; // Set application default language i.e fr

  // Private
  private _unsubscribeAll: Subject<any>;

  /**
   * Constructor
   *
   * @param {DOCUMENT} document
   * @param {Title} _title
   * @param {Renderer2} _renderer
   * @param {ElementRef} _elementRef
   * @param {CoreConfigService} _coreConfigService
   * @param {CoreSidebarService} _coreSidebarService
   * @param {CoreLoadingScreenService} _coreLoadingScreenService
   * @param {CoreMenuService} _coreMenuService
   * @param {CoreTranslationService} _coreTranslationService
   * @param {TranslateService} _translateService
   */
  constructor(
    @Inject(DOCUMENT) private document: any,
    private _title: Title,
    private _renderer: Renderer2,
    private _elementRef: ElementRef,
    public _coreConfigService: CoreConfigService,
    private _coreSidebarService: CoreSidebarService,
    private _coreLoadingScreenService: CoreLoadingScreenService,
    private _coreMenuService: CoreMenuService,
    private _coreTranslationService: CoreTranslationService,
    private _translateService: TranslateService,
    private _authenticationService: AuthenticationService,
  ) {


    const bodyEl = this.document.body as HTMLBodyElement;
    const htmlEl = this.document.documentElement as HTMLHtmlElement;

    // Ensure RTL/LTR is applied consistently on app boot (based on persisted config)
    try {
      const raw = localStorage.getItem('config');
      const appLang = raw ? JSON.parse(raw)?.app?.appLanguage : 'fr';
      const isRtl = appLang === 'ar';
      const dir = isRtl ? 'rtl' : 'ltr';
      const lang = isRtl ? 'ar' : 'en';

      htmlEl.dir = dir;
      htmlEl.lang = lang;
      bodyEl.dir = dir;
      bodyEl.lang = lang;
      bodyEl.classList.toggle('rtl', isRtl);
    } catch {
      // If config is malformed, fall back to LTR defaults
      htmlEl.dir = 'ltr';
      htmlEl.lang = 'en';
      bodyEl.dir = 'ltr';
      bodyEl.lang = 'en';
      bodyEl.classList.remove('rtl');
    }


    // Registering menu dynamicall below

    // Add languages to the translation service
    this._translateService.addLangs(['fr', 'en', 'ar']);

    // This language will be used as a fallback when a translation isn't found in the current language
    this._translateService.setDefaultLang('fr');

    // Set the translations for the menu
    this._coreTranslationService.translate(menuArabic, menuFrench, menuEnglish);

    // Set the private defaults
    // Set the private defaults
    this._unsubscribeAll = new Subject();

    // Subscribe to current user to filter menu dynamically
    this._authenticationService.currentUser.pipe(takeUntil(this._unsubscribeAll)).subscribe(user => {
      // Deep copy menu
      const clonedMenu = JSON.parse(JSON.stringify(menu));

      const filteredMenu = this.filterMenuByPermissions(clonedMenu, user);

      // Update menu definition variable just in case
      this.menu = filteredMenu;

      // Register/Update menu in CoreMenuService
      this._coreMenuService.unregister('main');
      this._coreMenuService.register('main', filteredMenu);
      this._coreMenuService.setCurrentMenu('main');
    });
  }

  // Lifecycle hooks
  // -----------------------------------------------------------------------------------------------------

  /**
   * On init
   */
  ngOnInit(): void {
    // Init wave effect (Ripple effect)
    Waves.init();

    // Subscribe to config changes
    this._coreConfigService.config.pipe(takeUntil(this._unsubscribeAll)).subscribe(config => {
      this.coreConfig = config;


      if (!localStorage.getItem("config")) {
        this._coreConfigService.setConfig(this.coreConfig)
      }

      // Set application default language.

      // Change application language? Read the ngxTranslate Fix

      // ? Use app-config.ts file to set default language
      const appLanguage = this.coreConfig.app.appLanguage || 'fr';
      this._translateService.use(appLanguage);

      // ? OR
      // ? User the current browser lang if available, if undefined use 'en'
      // const browserLang = this._translateService.getBrowserLang();
      // this._translateService.use(browserLang.match(/en|fr|de|pt/) ? browserLang : 'en');

      /**
       * ! Fix : ngxTranslate
       * ----------------------------------------------------------------------------------------------------
       */

      /**
       *
       * Using different language than the default ('en') one i.e French?
       * In this case, you may find the issue where application is not properly translated when your app is initialized.
       *
       * It's due to ngxTranslate module and below is a fix for that.
       * Eventually we will move to the multi language implementation over to the Angular's core language service.
       *
       **/

      // Set the default language to 'en' and then back to 'fr'.

      setTimeout(() => {
        this._translateService.setDefaultLang('fr');
        this._translateService.setDefaultLang(appLanguage);
      });

      /**
       * !Fix: ngxTranslate
       * ----------------------------------------------------------------------------------------------------
       */

      // Layout
      //--------

      // Remove default classes first
      this._elementRef.nativeElement.classList.remove(
        'vertical-layout',
        'vertical-menu-modern',
        'horizontal-layout',
        'horizontal-menu'
      );
      // Add class based on config options
      if (this.coreConfig.layout.type === 'vertical') {
        this._elementRef.nativeElement.classList.add('vertical-layout', 'vertical-menu-modern');
      } else if (this.coreConfig.layout.type === 'horizontal') {
        this._elementRef.nativeElement.classList.add('horizontal-layout', 'horizontal-menu');
      }

      // Navbar
      //--------

      // Remove default classes first
      this._elementRef.nativeElement.classList.remove(
        'navbar-floating',
        'navbar-static',
        'navbar-sticky',
        'navbar-hidden'
      );

      // Add class based on config options
      if (this.coreConfig.layout.navbar.type === 'navbar-static-top') {
        this._elementRef.nativeElement.classList.add('navbar-static');
      } else if (this.coreConfig.layout.navbar.type === 'fixed-top') {
        this._elementRef.nativeElement.classList.add('navbar-sticky');
      } else if (this.coreConfig.layout.navbar.type === 'floating-nav') {
        this._elementRef.nativeElement.classList.add('navbar-floating');
      } else {
        this._elementRef.nativeElement.classList.add('navbar-hidden');
      }

      // Footer
      //--------

      // Remove default classes first
      this._elementRef.nativeElement.classList.remove('footer-fixed', 'footer-static', 'footer-hidden');

      // Add class based on config options
      if (this.coreConfig.layout.footer.type === 'footer-sticky') {
        this._elementRef.nativeElement.classList.add('footer-fixed');
      } else if (this.coreConfig.layout.footer.type === 'footer-static') {
        this._elementRef.nativeElement.classList.add('footer-static');
      } else {
        this._elementRef.nativeElement.classList.add('footer-hidden');
      }

      // Blank layout
      if (
        this.coreConfig.layout.menu.hidden &&
        this.coreConfig.layout.navbar.hidden &&
        this.coreConfig.layout.footer.hidden
      ) {
        this._elementRef.nativeElement.classList.add('blank-page');
        // ! Fix: Transition issue while coming from blank page
        this._renderer.setAttribute(
          this._elementRef.nativeElement.getElementsByClassName('app-content')[0],
          'style',
          'transition:none'
        );
      } else {
        this._elementRef.nativeElement.classList.remove('blank-page');
        // ! Fix: Transition issue while coming from blank page
        setTimeout(() => {
          this._renderer.setAttribute(
            this._elementRef.nativeElement.getElementsByClassName('app-content')[0],
            'style',
            'transition:300ms ease all'
          );
        }, 0);
        // If navbar hidden
        if (this.coreConfig.layout.navbar.hidden) {
          this._elementRef.nativeElement.classList.add('navbar-hidden');
        }
        // Menu (Vertical menu hidden)
        if (this.coreConfig.layout.menu.hidden) {
          this._renderer.setAttribute(this._elementRef.nativeElement, 'data-col', '1-column');
        } else {
          this._renderer.removeAttribute(this._elementRef.nativeElement, 'data-col');
        }
        // Footer
        if (this.coreConfig.layout.footer.hidden) {
          this._elementRef.nativeElement.classList.add('footer-hidden');
        }
      }

      // Skin Class (Adding to body as it requires highest priority)
      if (this.coreConfig.layout.skin !== '' && this.coreConfig.layout.skin !== undefined) {
        this.document.body.classList.remove('default-layout', 'bordered-layout', 'dark-layout', 'semi-dark-layout');
        this.document.body.classList.add(this.coreConfig.layout.skin + '-layout');
      }
    });

    // Set the application page title
    this._title.setTitle(this.coreConfig.app.appTitle);
  }

  /**
   * On destroy
   */
  ngOnDestroy(): void {
    // Unsubscribe from all subscriptions
    this._unsubscribeAll.next();
    this._unsubscribeAll.complete();
  }

  // Public methods
  // -----------------------------------------------------------------------------------------------------

  /**
   * Toggle sidebar open
   *
   * @param key
   */
  toggleSidebar(key): void {
    this._coreSidebarService.getSidebarRegistry(key).toggleOpen();
  }

  /**
   * Filter menu by permissions and roles
   */
  filterMenuByPermissions(menuItems: any[], user: any): any[] {
    if (!user) {
      // If no user, maybe return empty or public items?
      // Assuming login is required, maybe empty.
      // But original code showed menu even if not logged in possibly?
      // Let's return items with NO role/permission requirements.
      return menuItems.filter(item => {
        // If item has roles or permissions requirements, hide it
        if ((item.role && item.role.length > 0) || (item.permissions && item.permissions.length > 0)) {
          return false;
        }
        if (item.children) {
          item.children = this.filterMenuByPermissions(item.children, user);
          if (item.children.length === 0) return false;
        }
        return true;
      });
    }

    return menuItems.filter(item => {
      // 1. Check Role
      if (item.role && item.role.length > 0) {
        const userRoles = user.appRoles ? user.appRoles.map(r => r.roleName) : [];
        const hasRole = item.role.some(r => userRoles.includes(r));
        if (!hasRole) return false;
      }

      // 2. Check Permission
      if (item.permissions && item.permissions.length > 0) {
        const userPermissions = user.permissions || [];
        const hasPermission = item.permissions.some(p => userPermissions.includes(p));
        if (!hasPermission) return false;
      }

      // 3. Process Children
      if (item.children) {
        item.children = this.filterMenuByPermissions(item.children, user);
        // If it's a section or collapisble and all children are gone, hide it
        if (item.children.length === 0) {
          return false;
        }
      }

      return true;
    });
  }
}
