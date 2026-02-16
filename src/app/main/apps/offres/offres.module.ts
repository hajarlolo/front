import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { OffresComponent } from './offres.component';
import { CoreCommonModule } from '@core/common.module';

import { AuthGuard } from 'app/auth/helpers/auth.guards';

const routes: Routes = [
  {
    path: '',
    component: OffresComponent,
    canActivate: [AuthGuard],
    data: { permission: 'offer:read' }
  }
];

@NgModule({
  declarations: [OffresComponent],
  imports: [
    CommonModule,
    CoreCommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule.forChild(routes)
  ]
})
export class OffresModule { }
