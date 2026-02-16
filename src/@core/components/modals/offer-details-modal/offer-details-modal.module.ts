import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OfferDetailsModalComponent } from './offer-details-modal.component';
// import { FeatherModule } from 'angular-feather';

@NgModule({
  declarations: [OfferDetailsModalComponent],
  imports: [
    CommonModule,
    // FeatherModule
  ],
  exports: [OfferDetailsModalComponent]
})
export class OfferDetailsModalModule { }
