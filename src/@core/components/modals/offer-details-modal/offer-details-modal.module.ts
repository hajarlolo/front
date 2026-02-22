import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OfferDetailsModalComponent } from './offer-details-modal.component';
import { TranslateModule } from '@ngx-translate/core';
// import { FeatherModule } from 'angular-feather';

@NgModule({
  declarations: [OfferDetailsModalComponent],
  imports: [
    CommonModule,
    TranslateModule
    // FeatherModule
  ],
  exports: [OfferDetailsModalComponent]
})
export class OfferDetailsModalModule { }
