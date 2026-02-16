import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { DashboardsComponent } from './dashboards.component';
import { CoreCommonModule } from '@core/common.module';

import { OfferDetailsModalModule } from '@core/components/modals/offer-details-modal/offer-details-modal.module';

import { AuthGuard } from 'app/auth/helpers/auth.guards';

const routes: Routes = [
  {
    path: '',
    component: DashboardsComponent,
    canActivate: [AuthGuard],
    data: { permission: 'dashboard:read' }
  },
  {
    path: 'content',
    component: DashboardsComponent,
    canActivate: [AuthGuard],
    data: { app: 'Documania Content', permission: 'dashboard:read' }
  },
  {
    path: 'courrier',
    component: DashboardsComponent,
    canActivate: [AuthGuard],
    data: { app: 'Documania Courrier', permission: 'dashboard:read' }
  },
  {
    path: 'record',
    component: DashboardsComponent,
    canActivate: [AuthGuard],
    data: { app: 'Record Managers', permission: 'dashboard:read' }
  }
];

@NgModule({
  declarations: [DashboardsComponent],
  imports: [
    CommonModule,
    CoreCommonModule,
    RouterModule.forChild(routes),
    OfferDetailsModalModule
  ]
})
export class DashboardsModule { }
