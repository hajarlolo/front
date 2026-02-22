import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CoreTranslationService } from '@core/services/translation.service';
import { locale as français } from 'app/main/pages/i18n/fr';
import { locale as english } from 'app/main/pages/i18n/en';
import { locale as arabic } from 'app/main/pages/i18n/ar';

@Component({
  selector: 'app-offer-details-modal',
  templateUrl: './offer-details-modal.component.html',
  styleUrls: ['./offer-details-modal.component.scss']
})
export class OfferDetailsModalComponent {
  @Input() offer: any;
  @Input() show: boolean = false;
  @Output() close = new EventEmitter<void>();

  constructor(private _coreTranslationService: CoreTranslationService) {
    this._coreTranslationService.translate(français, english, arabic);
  }

  onClose() {
    this.close.emit();
  }
}