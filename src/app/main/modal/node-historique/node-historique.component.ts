import { Component, Input, OnInit } from '@angular/core';
import { CoreTranslationService } from '@core/services/translation.service';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { NodesService } from 'app/main/nodes/nodes/nodes.service';
import { locale as français } from 'app/main/modal/i18N/fr'
import { locale as arabic } from 'app/main/modal/i18N/ar'
import { locale as english } from 'app/main/modal/i18N/en'
import { Observable, Subject } from 'rxjs';
import { FileplanService } from 'app/main/FilePlan/fileplan.service';
import { ExportService } from 'app/main/shared/export.service';
import { CoreConfigService } from '@core/services/config.service';
import { takeUntil } from 'rxjs/operators';
import { User } from 'app/auth/models';
import { environment } from 'environments/environment';
import { LangageSelectionComponent } from '../../madal/langage-selection/langage-selection.component';
import { Status } from 'app/main/enum/Status';

@Component({
  selector: 'app-node-historique',
  templateUrl: './node-historique.component.html',
  styleUrls: ['./node-historique.component.scss']
})
export class NodeHistoriqueComponent implements OnInit {

  @Input("id") id;


  public page: number = 0;
  public pageSize: number = 10;
  public nodes: any[] = [];
  public form;
  public node;
  public status = Status.Disponible
  totalPages;
  maxPagesToShow: any = 5;
  currentPage: number;
  size: any;
  arr: number[];
  target: any;
  totalElements: number;
  clicked = false;
  clicked1 = false;
  private _unsubscribeAll: Subject<any>;
  currentUser: User;

  constructor(private exportService: ExportService, private fileplanservice: FileplanService, private nodeService: NodesService, public modal: NgbActiveModal, private modalService: NgbModal, private _coreTranslationService: CoreTranslationService) {
    this._coreTranslationService.translate(français, arabic, english)
    this._unsubscribeAll = new Subject();
  }

  ngOnInit(): void {

    this.currentUser = JSON.parse(localStorage.getItem('User'))


    this.search()
  }

  onPageChange(pageNumber: number): void {
    this.page = pageNumber

    // this.currentPage = pageNumber
    this.search()

  }

  search() {

    let pagination = { page: this.page, pageSize: this.pageSize };

    let isUser;

    if (this.currentUser.appRoles[0].roleName == "ROLE_USER") {
      isUser = 1
    } else  {
      isUser = 0
    }

    this.nodeService.getHistoriqueNodesById(this.id, pagination, isUser)
      .subscribe((nodes: any) => {
        this.nodes = nodes.content
        this.totalPages = nodes.totalPages;
        this.currentPage = nodes.number;
        this.page = nodes.number;
        this.pageSize = nodes.size;
        this.size = nodes.size;
        this.totalElements = nodes.totalElements
        this.arr = Array(this.totalPages).fill(0).map((x, i) => i);
      })
  }


  exportAsPDF() {
    const modalRef = this.modalService.open(LangageSelectionComponent, { keyboard: false, centered: true, backdrop: "static" });
    modalRef.componentInstance.lang.subscribe((r) => {
    this.clicked = true
    this.fileplanservice
      .exportHistorique(this.id, 'pdf', r)
      .subscribe((r) => {
        this.b64toBlob(r['file'], "application/pdf").subscribe((res: any) => {
          const blobUrl = URL.createObjectURL(res);
          const link = document.createElement('a');
          link.href = blobUrl;
          link.download = environment.title1;
          link.dispatchEvent(
            new MouseEvent('click', { bubbles: true, cancelable: true, view: window })
          );
          this.clicked = false
        });
      });
    });
  }

  exportAsEXCEL() {
    const modalRef = this.modalService.open(LangageSelectionComponent, { keyboard: false, centered: true, backdrop: "static" });
    modalRef.componentInstance.lang.subscribe((r) => {
    this.clicked1 = true
    this.fileplanservice
      .exportHistorique(this.id, 'xl', r)
      .subscribe((r) => {
        this.b64toBlob(r['file'],).subscribe((res: any) => {
          this.exportService.saveAsExcelFile(res, `documania_`);
          this.clicked1 = false
        });
      });
    });
  }

  b64toBlob(b64Data, contentType = '', sliceSize = 512) {
    return new Observable((sub) => {
      const byteCharacters = atob(b64Data);
      const byteArrays = [];

      for (
        let offset = 0;
        offset < byteCharacters.length;
        offset += sliceSize
      ) {
        const slice = byteCharacters.slice(offset, offset + sliceSize);

        const byteNumbers = new Array(slice.length);
        for (let i = 0; i < slice.length; i++) {
          byteNumbers[i] = slice.charCodeAt(i);
        }

        const byteArray = new Uint8Array(byteNumbers);
        byteArrays.push(byteArray);
      }

      const blob = new Blob(byteArrays, { type: contentType });

      sub.next(blob);
    });
  }
}
