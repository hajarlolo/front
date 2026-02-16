import { query } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { NgSelectModule } from '@ng-select/ng-select';
import { NgxDatatableModule } from '@swimlane/ngx-datatable';
import { Ng2FlatpickrModule } from 'ng2-flatpickr';
import { SweetAlert2Module } from '@sweetalert2/ngx-sweetalert2';
import { CoreCommonModule } from '@core/common.module';
import { CoreDirectivesModule } from '@core/directives/directives';
import { CorePipesModule } from '@core/pipes/pipes.module';
import { CoreSidebarModule } from '@core/components';

// import { InvoiceListService } from 'app/main/apps/invoice/invoice-list/invoice-list.service';
// import { InvoiceModule } from 'app/main/apps/invoice/invoice.module';

import { UserEditComponent } from 'app/main/apps/user/user-edit/user-edit.component';
import { UserEditService } from 'app/main/apps/user/user-edit/user-edit.service';

import { UserListComponent } from 'app/main/apps/user/user-list/user-list.component';
import { UserListService } from 'app/main/apps/user/user-list/user-list.service';

import { UserViewComponent } from 'app/main/apps/user/user-view/user-view.component';
import { UserViewService } from 'app/main/apps/user/user-view/user-view.service';
import { NewUserSidebarComponent } from 'app/main/apps/user/user-list/new-user-sidebar/new-user-sidebar.component';
import { TranslateModule } from '@ngx-translate/core';
import { AuthGuard } from 'app/auth/helpers';

// routing
const routes: Routes = [
  {
    path: 'user-list',
    component: UserListComponent,
    canActivate: [AuthGuard],
    data: { animation: 'UserListComponent', roles: ["ROLE_ADMIN", "ROLE_ADMINFON", "ROLE_ADMINTECH"] }
  },
  {
    path: 'user-view/:id',
    component: UserViewComponent,
    resolve: {
      data: UserViewService,
      // InvoiceListService
    },
    data: {
      path: 'view/:id', animation: 'UserViewComponent',

      roles: ["ROLE_ADMIN", "ROLE_ADMINFON", "ROLE_ADMINTECH"]
    },
    canActivate: [AuthGuard]
  },
  {
    path: 'user-edit/:id',

    component: UserEditComponent,

    data: { animation: 'UserEditComponent', roles: ["ROLE_ADMIN", "ROLE_ADMINFON", "ROLE_ADMINTECH"] }
    , canActivate: [AuthGuard]
  }
  // ,
  // {
  //   path: 'user-view',
  //   redirectTo: '/apps/user/user-view/:id' // Redirection
  // },
  // {
  //   path: 'user-edit',
  //   redirectTo: '/apps/user/user-edit/:id' // Redirection
  // }
];

@NgModule({
  declarations: [UserListComponent, UserViewComponent, UserEditComponent, NewUserSidebarComponent],
  imports: [
    CommonModule,
    RouterModule.forChild(routes),
    CoreCommonModule,
    FormsModule,
    NgbModule,
    TranslateModule,
    NgSelectModule,
    Ng2FlatpickrModule,
    NgxDatatableModule,
    CorePipesModule,
    CoreDirectivesModule,
    // InvoiceModule,
    CoreSidebarModule, SweetAlert2Module.forRoot()
  ],
  providers: [UserViewService, UserEditService]
})
export class UserModule { }
