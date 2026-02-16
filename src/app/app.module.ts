import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouterModule, Routes } from '@angular/router';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import 'hammerjs';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { ToastrModule } from 'ngx-toastr';

import { CoreModule } from '@core/core.module';
import { CoreCommonModule } from '@core/common.module';
import { CoreSidebarModule, CoreThemeCustomizerModule, OfferDetailsModalModule } from '@core/components';
import { CoreSidebarService } from '@core/components/core-sidebar/core-sidebar.service';
import { CoreDirectivesModule } from '@core/directives/directives';

import { coreConfig } from 'app/app-config';
import { AppComponent } from 'app/app.component';
import { LayoutModule } from 'app/layout/layout.module';
import { AuthGuard, ErrorInterceptor, JwtInterceptor } from './auth/helpers';
import { UserService } from './auth/service/user.service';

const appRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboards'
  },
  {
    path: 'pages',
    loadChildren: () => import('./main/pages/pages.module').then(m => m.PagesModule)
  },
  {
    path: 'dashboards',
    loadChildren: () => import('./main/apps/dashboards/dashboards.module').then(m => m.DashboardsModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'clients',
    loadChildren: () => import('./main/apps/clients/clients.module').then(m => m.ClientsModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'technologies',
    loadChildren: () => import('./main/apps/technologies/technologies.module').then(m => m.TechnologiesModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'offres',
    loadChildren: () => import('./main/apps/offres/offres.module').then(m => m.OffresModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'abonnements',
    loadChildren: () => import('./main/apps/abonnements/abonnements.module').then(m => m.AbonnementsModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'parametres',
    loadChildren: () => import('./main/apps/parametres/parametres.module').then(m => m.ParametresModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'profile',
    loadChildren: () => import('./main/profile/profile.module').then(m => m.ProfileModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'user',
    loadChildren: () => import('./main/apps/user/user.module').then(m => m.UserModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'historique',
    loadChildren: () => import('./main/apps/historique/historique.module').then(m => m.HistoriqueModule),
    canActivate: [AuthGuard]
  },
  {
    path: '**',
    redirectTo: '/pages/miscellaneous/error'
  }
];

@NgModule({
  declarations: [
    AppComponent
  ],
  imports: [
    BrowserModule,
    CommonModule,
    BrowserAnimationsModule,
    HttpClientModule,
    RouterModule.forRoot(appRoutes, {
      scrollPositionRestoration: 'enabled',
      useHash: true
    }),
    TranslateModule.forRoot(),
    NgbModule,
    ToastrModule.forRoot({
      positionClass: 'toast-top-center',
      preventDuplicates: true
    }),
    CoreModule.forRoot(coreConfig),
    CoreCommonModule,
    CoreSidebarModule,
    CoreThemeCustomizerModule,
    OfferDetailsModalModule,
    CoreDirectivesModule,
    LayoutModule,
    FormsModule,
    ReactiveFormsModule
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: JwtInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true },
    UserService,
    CoreSidebarService
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
