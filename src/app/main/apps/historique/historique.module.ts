import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HistoriqueComponent } from './historique.component';
import { CoreCommonModule } from '@core/common.module';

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
        CoreCommonModule
    ]
})
export class HistoriqueModule { }
