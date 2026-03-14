import { FormsModule } from '@angular/forms';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { ClientsComponent } from './clients.component';
import { CoreCommonModule } from '@core/common.module';
import { NgSelectModule } from '@ng-select/ng-select';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';

import { AuthGuard } from 'app/auth/helpers/auth.guards';

const routes: Routes = [
  {
    path: '',
    component: ClientsComponent,
    canActivate: [AuthGuard],
    data: { permission: 'client:read' }
  }
];

@NgModule({
  declarations: [ClientsComponent],
  imports: [
    CommonModule,
    CoreCommonModule,
    FormsModule,
    NgSelectModule,
    NgbModule,
    RouterModule.forChild(routes)
  ]
})
export class ClientsModule { }
