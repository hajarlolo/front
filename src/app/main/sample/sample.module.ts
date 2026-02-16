import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';


import { CoreCommonModule } from '@core/common.module';
import { ContentHeaderModule } from 'app/layout/components/content-header/content-header.module';
import { SampleComponent } from './sample.component';
import { HomeComponent } from './home.component';
import { CoreSidebarModule } from '@core/components/core-sidebar/core-sidebar.module';
import { UsersComponent } from './users/users.component';
import { Role } from 'app/auth/models';
import { AuthGuard } from 'app/auth/helpers';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';


const routes = [
  {
    path: 'home',
    component: HomeComponent,
    data: { animation: 'home' }
  },
  {
    path: 'sample',
    component: SampleComponent,
    canActivate:[AuthGuard],
    data: { 
      roles:[Role.Admin],animation: 'sample'}
  }
];

@NgModule({
  declarations: [SampleComponent, HomeComponent, UsersComponent ],
  imports: [RouterModule.forChild(routes), ContentHeaderModule, NgbModule, TranslateModule, CoreCommonModule, CoreSidebarModule,],
  exports: [SampleComponent, HomeComponent]
})
export class SampleModule {}
