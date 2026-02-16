import { TranslateService } from '@ngx-translate/core';
import { Component, OnInit } from '@angular/core';
import { StatusService } from 'app/status.service';
import { Status } from 'app/interfaces/status';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { FormBuilder, Validators } from '@angular/forms';
import {locale as français} from 'app/main/status/i18N/fr' 
import {locale as arabic} from 'app/main/status/i18N/ar' 
import { locale as english } from 'app/main/status/i18N/en'
import { CoreTranslationService } from '@core/services/translation.service';

import Swal from 'sweetalert2';
@Component({
  selector: 'app-statu',
  templateUrl: './statu.component.html',
  styleUrls: ['./statu.component.scss']
})
export class StatuComponent implements OnInit {
  status:Status[] = [];
  form;
  loading:Boolean
  public page: number = 0;
  public pageSize: number = 10;
  totalPages;
  maxPagesToShow: any = 5;
  currentPage: number;
  size: any;
  arr: number[];
  totalElements: number;
  constructor(private _coreTranslationService: CoreTranslationService,
    fb: FormBuilder, private service: StatusService, private modalService: NgbModal, private translateService: TranslateService) { 
    this.form = fb.group({
      name:['',Validators.required],
      label:['',Validators.required],
      color:['',Validators.required]
    })
    this._coreTranslationService.translate(arabic, français, english);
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

  modalOpenForm(modalForm) {
    this.modalService.open(modalForm);
  }

  // modal Open Srolling Long Content
  modalOpenSLC(modalSLC) {
    this.modalService.open(modalSLC);
  }

  // modal Open Srolling Long Content Inside
  modalOpenSLCIM(modalSLCIM) {
    this.modalService.open(modalSLCIM, { scrollable: true });
  }

  onPageChange(pageNumber: number): void {
    this.page = pageNumber

    // this.currentPage = pageNumber
    this.getStatus()

  }

  getStatus() {
    let pagination = { page: this.page, pageSize: this.pageSize };
    this.service.getAllPage(pagination).subscribe(status => {
      this.status = status["content"]
      this.totalPages = status["totalPages"];
      this.currentPage = status["number"];
      this.page = status["number"];
      this.pageSize = status["size"];
      this.size = status["size"];
      this.totalElements = status["totalElements"]
      this.arr = Array(this.totalPages).fill(0).map((x, i) => i);
      this.loading = false
    })
  }

  ngOnInit(): void {
    this.loading=true
    this.getStatus()
   
  }

  reset(){
    this.form.reset()
  }

  onAdd(status:any){
    // console.log(this.form.value);
    let statu = this.status.find(st=>st.name === status.name)
    if (statu) {
      this.reset()
      return Swal.fire({
        icon: 'error',
        title: this.translateService.instant("STATUS.MSG1"),
        customClass: {
          confirmButton: 'btn btn-success'
        }
      })
    }

    this.service.add(status).subscribe(statuss=>{
      this.status = [statuss,...this.status]
      // console.log(statuss);
    //  this.getStatus()
     Swal.fire({
      icon: 'success',
       title: this.translateService.instant("STATUS.MSG2"),
 
      customClass: {
        confirmButton: 'btn btn-success'
      }
    })
    this.reset()


    })
    
  }
/*
  onDelete(nom:string){
    // console.log("this is name");
    
    // console.log(this.form.get('name'));
    
    this.service.delete(nom).subscribe(()=>{
      // this.status = this.status.filter(s=>s.name !== nom)
      this.getStatus()
      Swal.fire({
        icon: 'success',
        title: this.translateService.instant("STATUS.MSG3"),
   
        customClass: {
          confirmButton: 'btn btn-success'
        }
      })
      console.log(this.status);
      
    })
  }

*/
  onDelete(nom: string): void {
    
    this.service.delete(nom).subscribe(
      (response) => {
        if (response) {
          this.getStatus(); 
  
          Swal.fire({
            icon: 'success',
            title: this.translateService.instant("STATUS.MSG3"),
            customClass: {
              confirmButton: 'btn btn-success'
            }
          });
        } else {
          this.getStatus(); 
          Swal.fire({
            icon: 'info',
            title: this.translateService.instant("STATUS.MSG33"),
            customClass: {
              confirmButton: 'btn btn-info'
            }
          });
        }
       
      },
      (error) => {
        Swal.fire({
          icon: 'error',
          title: 'Error deleting status',
          text: error.message,
          customClass: {
            confirmButton: 'btn btn-error'
          }
        });
      }
    );
  }
  
}
