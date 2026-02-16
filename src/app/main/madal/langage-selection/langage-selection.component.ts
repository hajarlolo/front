import { Component, OnInit, Output, EventEmitter } from '@angular/core';
import { CoreTranslationService } from '@core/services/translation.service';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { FileplanService } from 'app/main/FilePlan/fileplan.service';
import { ExportService } from 'app/main/shared/export.service';
import { locale as français } from 'app/main/modal/i18N/fr'
import { locale as arabic } from 'app/main/modal/i18N/ar'
import { locale as english } from 'app/main/modal/i18N/en'
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-langage-selection',
  templateUrl: './langage-selection.component.html',
  styleUrls: ['./langage-selection.component.scss']
})
export class LangageSelectionComponent implements OnInit {

  @Output() lang = new EventEmitter<any>();

  form: FormGroup
  constructor(private fb: FormBuilder, public modal: NgbActiveModal, private _coreTranslationService: CoreTranslationService) { }

  ngOnInit(): void {
    this._coreTranslationService.translate(français, arabic, english)
    this.form = this.fb.group({
      lang: ["fr", Validators.required]
    })
  }


  save() {
  //  console.log(this.form.controls["lang"].value)
    this.lang.emit(this.form.controls["lang"].value)
    this.modal.dismiss()
  }
}
