import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { StatusService } from 'app/status.service';
import { CoreCommonModule } from '@core/common.module';
import { CardSnippetModule } from '@core/components/card-snippet/card-snippet.module';
import { ContentHeaderModule } from 'app/layout/components/content-header/content-header.module';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { StatuComponent } from './list-status/statu.component';
import { EditStatusComponent } from './edit-status/edit-status.component';
import { TranslateModule } from '@ngx-translate/core';

import { SweetAlert2Module } from '@sweetalert2/ngx-sweetalert2';
import { AuthGuard } from 'app/auth/helpers';
const appRoutes: Routes = [
  // {path:'status',component:StatuComponent,pathMatch:'full'},
  {path:'status/edit-status/:name',component:EditStatusComponent,pathMatch:'full',canActivate:[AuthGuard]}
]

@NgModule({
  declarations: [StatuComponent, EditStatusComponent],
  imports: [
    CommonModule, RouterModule.forChild(appRoutes), NgbModule, TranslateModule, ContentHeaderModule, CardSnippetModule, NgbModule, CoreCommonModule, SweetAlert2Module.forRoot()
  ],providers:[StatusService]
})
export class StatusModule { }
