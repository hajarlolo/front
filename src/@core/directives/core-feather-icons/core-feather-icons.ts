import { Directive, ElementRef, Input, Inject, ChangeDetectorRef, OnChanges, SimpleChanges } from '@angular/core';

import * as Feather from 'feather-icons';

@Directive({
  selector: '[data-feather]'
})
export class FeatherIconDirective implements OnChanges {
  // Private
  private _nativeElement: any;

  @Input('data-feather') name!: string;
  @Input() class!: string;
  @Input() size!: string;
  @Input() inner!: boolean;

  /**
   * Constructor
   *
   * @param {ElementRef} _elementRef
   */
  constructor(
    @Inject(ElementRef) private _elementRef: ElementRef,
    @Inject(ChangeDetectorRef) private _changeDetector: ChangeDetectorRef
  ) { }

  ngOnChanges(changes: SimpleChanges) {
    // Get the native element
    this._nativeElement = this._elementRef.nativeElement;

    // SVG parameters with fallback to existing values
    const name = changes.name ? changes.name.currentValue : this.name;
    const size = changes.size ? changes.size.currentValue : (this.size || '14');
    const className = changes.class ? changes.class.currentValue : (this.class || '');

    if (!name || !Feather.icons[name]) {
      return;
    }

    // Create SVG
    const svg = Feather.icons[name].toSvg({
      class: className,
      width: size,
      height: size
    });

    // Set SVG
    // Using innerHTML is much safer as it doesn't destroy the host element which holds the directive
    this._nativeElement.innerHTML = svg;

    this._changeDetector.markForCheck();
  }
}
