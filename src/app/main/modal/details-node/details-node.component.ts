import { HttpClient } from '@angular/common/http';
import { Component, Input, OnInit } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { locale as français } from 'app/main/modal/i18N/fr'
import { locale as arabic } from 'app/main/modal/i18N/ar'
import { locale as english } from 'app/main/modal/i18N/en'
import { CoreTranslationService } from '@core/services/translation.service';
@Component({
  selector: 'app-details-node',
  templateUrl: './details-node.component.html',
  styleUrls: ['./details-node.component.scss']
})
export class DetailsNodeComponent implements OnInit {

  @Input() node;
  @Input() mode;
  detail;
  details = new Array;

  constructor(public modal: NgbActiveModal, private http: HttpClient, private _coreTranslationService: CoreTranslationService) {
    this._coreTranslationService.translate(français, arabic, english)
  }

  ArrayNoNeed: Array<any>;


  ngOnInit(): void {

    if (this.node.fromCm == 1) {
      const url: string = 'assets/noNeed.json';
      this.http.get(url).subscribe((response: any) => {
        this.ArrayNoNeed = response;
        this.details = new Array();
        let data;
        if (this.mode == "node") {
          data = JSON.parse(this.node.description)
        } else if (this.mode == "element") {
          data = JSON.parse(this.node.details)
        }
        this.detail = { key: "", value: "" }
        for (const key in data) {
          if (this.ArrayNoNeed.length > 0) {
            if (!this.ArrayNoNeed.includes(key)) {
              this.detail.key = key
              this.detail.value = data[key]
              this.details.push(this.detail)
              this.detail = { key: "", value: "" }
            }
          }
        }
      });
    }

  }

}
