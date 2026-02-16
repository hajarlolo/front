import { Component, Input, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-offer-details-modal',
  templateUrl: './offer-details-modal.component.html',
  styleUrls: ['./offer-details-modal.component.scss']
})
export class OfferDetailsModalComponent {
  @Input() offer: any;
  @Input() show: boolean = false;
  @Output() close = new EventEmitter<void>();

  constructor() { }

  onClose() {
    this.close.emit();
  }
}