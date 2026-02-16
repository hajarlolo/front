import { FormsModule } from '@angular/forms';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { AbonnementsComponent } from './abonnements.component';
import { CoreCommonModule } from '@core/common.module';

import { AuthGuard } from 'app/auth/helpers/auth.guards';

const routes: Routes = [
  {
    path: '',
    component: AbonnementsComponent,
    canActivate: [AuthGuard],
    data: { permission: 'subscription:read' }
  }
];

@NgModule({
  declarations: [AbonnementsComponent],
  imports: [
    CommonModule,
    CoreCommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule.forChild(routes)
  ]
})
export class AbonnementsModule { }
