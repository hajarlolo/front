import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HistoriqueComponent } from './historique.component';
import { CoreCommonModule } from '@core/common.module';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';

import { NgSelectModule } from '@ng-select/ng-select';

const routes: Routes = [
    {
        path: '',
        component: HistoriqueComponent
    },
    {
        path: ':entity',
        component: HistoriqueComponent
    }
];

@NgModule({
    declarations: [HistoriqueComponent],
    imports: [
        CommonModule,
        RouterModule.forChild(routes),
        FormsModule,
        ReactiveFormsModule,
        CoreCommonModule,
        NgSelectModule,
        NgbModule
    ]
})
export class HistoriqueModule { }
