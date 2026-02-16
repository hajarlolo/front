import { Component, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { StatusService } from 'app/status.service';
import { NgForm ,FormBuilder, Validators } from '@angular/forms';
import { HttpHeaders } from '@angular/common/http';
import {locale as français} from 'app/main/status/i18N/fr' 
import {locale as arabic} from 'app/main/status/i18N/ar' 
import { locale as english } from 'app/main/status/i18N/en'
import { CoreTranslationService } from '@core/services/translation.service';
import { cloneDeep } from 'lodash';

import Swal from 'sweetalert2';
import { TranslateService } from '@ngx-translate/core';
@Component({
  selector: 'app-edit-status',
  templateUrl: './edit-status.component.html',
  styleUrls: ['./edit-status.component.scss']
})
export class EditStatusComponent implements OnInit {
  urlLastValue:string;
  public currenRow:any;
  public form;
  public tempRow;


  constructor(private translateService: TranslateService, private _coreTranslationService: CoreTranslationService, private router: Router, private service: StatusService, fb: FormBuilder) {
    this.form = fb.group({
      name:['',Validators.required],
      label:['',Validators.required],
      color:['',Validators.required]
    })
    this._coreTranslationService.translate(arabic, français, english);
    
    this._unsubscribeAll = new Subject();
    this.urlLastValue = this.url.substr(this.url.lastIndexOf('/') + 1);
   }

   private _unsubscribeAll: Subject<any>;
   public url = this.router.url;

  ngOnInit(): void {

    this.service.getStatu(this.urlLastValue).subscribe(statu => {

      //  console.log(statu)
      this.currenRow = statu
      this.tempRow = cloneDeep(this.currenRow);
      this.form.setValue(statu)
    })
    
  }

  get name(){
    return this.form.get('name')
   }
   get label(){
    return this.form.get('label')
   }
   get color(){
    return this.form.get('color')
   }


  onUpdate() {


    this.service.update(this.urlLastValue, this.form.value).subscribe(res => {
      Swal.fire({
        icon: 'success',
        title: this.translateService.instant("STATUS.MSG4"),
        customClass: {
          confirmButton: 'btn btn-success'
        }
      })
    })
  }

  resetFormWithDefaultValues() {
    // console.log(this.tempRow);
    
    this.form.reset(this.tempRow);
  }


  


  



}
