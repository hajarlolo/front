import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ParametresComponent } from './parametres.component';
import { CoreCommonModule } from '@core/common.module';

import { AuthGuard } from 'app/auth/helpers/auth.guards';

const routes: Routes = [
  {
    path: '',
    component: ParametresComponent,
    canActivate: [AuthGuard],
    data: { permission: 'user:read' }
  }
];

import { NgSelectModule } from '@ng-select/ng-select';

@NgModule({
  declarations: [ParametresComponent],
  imports: [
    CommonModule,
    RouterModule.forChild(routes),
    FormsModule,
    CoreCommonModule,
    NgSelectModule
  ]
})
export class ParametresModule { }
