import { Component, OnInit, OnDestroy, ViewEncapsulation, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgForm, FormGroup, FormControl } from '@angular/forms';
import {locale as français} from 'app/main/apps/user/i18N/fr' 
import { locale as arabic } from 'app/main/apps/user/i18N/ar'
import { locale as english } from 'app/main/apps/user/i18N/en'
import { CoreTranslationService } from '@core/services/translation.service';


import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { FlatpickrOptions } from 'ng2-flatpickr';
import { cloneDeep } from 'lodash';

import { UserEditService } from 'app/main/apps/user/user-edit/user-edit.service';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from 'environments/environment';
import Swal from 'sweetalert2';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-user-edit',
  templateUrl: './user-edit.component.html',
  styleUrls: ['./user-edit.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class UserEditComponent implements OnInit, OnDestroy {
  // Public
  public url = this.router.url;
  public urlLastValue;
  public rows;
  public currentRow;
  public tempRow;
  public avatarImage: string="";


  @ViewChild('accountForm') accountForm: NgForm;

  public birthDateOptions: FlatpickrOptions = {
    altInput: true
  };

  public selectMultiLanguages = ['English', 'Spanish', 'French', 'Russian', 'German', 'Arabic', 'Sanskrit'];
  public selectMultiLanguagesSelected = [];

  // Private
  private _unsubscribeAll: Subject<any>;
  
  /**
   * Constructor
   *
   * @param {Router} router
   * @param {UserEditService} _userEditService
   */
  id:number
  constructor(private _coreTranslationService: CoreTranslationService, private translateService: TranslateService
    ,private router: Router, private service: UserEditService,private route: ActivatedRoute,private http: HttpClient) {
    // this._unsubscribeAll = new Subject();
    this.urlLastValue = this.url.substr(this.url.lastIndexOf('/') + 1);
    this._coreTranslationService.translate(arabic, français, english);

    

    
  }

  resetFormWithDefaultValues() {
    this.accountForm.resetForm(this.tempRow);
  }

  uploadImage(event: any) {
    if (event.target.files && event.target.files[0]) {
      let reader = new FileReader();

      reader.onload = (event: any) => {
        this.avatarImage = event.target.result;

      };

      reader.readAsDataURL(event.target.files[0]);
    }
  }

  private header=new HttpHeaders({"content-type":"application/json"})
  submit(form, event) {

    event.preventDefault();
    let User:any
    if (form.valid && form.controls['role'].value) {
      User={
        id:this.urlLastValue,
        username:form.value.username,
        fullname:form.value.fullname,
        email:form.value.email,
        avatar:this.avatarImage
      }

 
      this.http.put(environment.apiUrl + '/edituser/' + form.controls['role'].value, User, { headers: this.header }).subscribe(res => {
        Swal.fire({
          icon: 'success',
          title: this.translateService.instant("MENU.MSG3"),

          customClass: {
            confirmButton: 'btn btn-success'
          }
        })


      })

    }
  }
  fn(p){
  
  }

  loadUser(){
    this.service.getUser(Number(this.urlLastValue)).subscribe(user=>{
      this.currentRow = user
      this.avatarImage = this.currentRow.avatar;
      this.tempRow = cloneDeep(this.currentRow);
    })
  }

  ngOnInit(): void {
    this.loadUser()
  }

  ngOnDestroy(): void {
  }
}
