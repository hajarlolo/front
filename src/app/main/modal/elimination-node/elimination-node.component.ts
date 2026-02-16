import { TranslateService } from '@ngx-translate/core';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CoreTranslationService } from '@core/services/translation.service';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { NodesService } from 'app/main/nodes/nodes/nodes.service';
import { locale as français } from 'app/main/modal/i18N/fr'
import { locale as arabic } from 'app/main/modal/i18N/ar'
import { locale as english } from 'app/main/modal/i18N/en'
import { NodeHistoriqueComponent } from '../node-historique/node-historique.component';
import { DetailsNodeComponent } from '../details-node/details-node.component';
import { Observable } from 'rxjs';
import Swal from 'sweetalert2';
import { FormBuilder, FormGroup } from '@angular/forms';
import { DistructionService } from 'app/main/distruction/distruction.service';
import { environment } from 'environments/environment';
import { ViewerComponent } from '../viewer/viewer.component';
import { DomSanitizer } from '@angular/platform-browser';

@Component({
  selector: 'app-elimination-node',
  templateUrl: './elimination-node.component.html',
  styleUrls: ['./elimination-node.component.scss']
})
export class EliminationNodeComponent implements OnInit {

  @Input("elimination") elimination;
  @Input("mode") mode;
  @Output() end = new EventEmitter<any>();

  public page: number = 0;
  public pageSize: number = 10;
  public nodes: any[] = [];

  totalPages;
  maxPagesToShow: any = 5;
  currentPage: number;
  size: any;
  arr: number[];
  target: any;
  totalElements: number;
  document: any;
  clicked1 = false
  clicked2 = false
  clicked3 = false
  form: FormGroup
  constructor(private sanitizer : DomSanitizer,private fb: FormBuilder, private translateService: TranslateService, private nodeService: NodesService, public modal: NgbActiveModal, private distructionService: DistructionService, private modalService: NgbModal, private _coreTranslationService: CoreTranslationService) {
    this._coreTranslationService.translate(français, arabic, english)
    this.form = this.fb.group({
      data: [""]
    })
  }

  ngOnInit(): void {
    this.search()
  }

  onPageChange(pageNumber: number): void {
    this.page = pageNumber

    // this.currentPage = pageNumber
    this.search()

  }

  search() {

    let pagination = { page: this.page, pageSize: this.pageSize };


    this.nodeService.getNodesByIdElimination(this.elimination.id, pagination)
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

  modalOpenFormNodeHistorique(node) {

    const modalRef = this.modalService.open(NodeHistoriqueComponent, { keyboard: false, centered: true, backdrop: "static", size: "xl" });
    modalRef.componentInstance.id = node.id;

  }

  // detailsNodes(element) {
  //   const modalRef = this.modalService.open(DetailsNodeComponent, { keyboard: false, centered: true, backdrop: "static" });
  //   modalRef.componentInstance.node = element;
   
  //   modalRef.componentInstance.mode = "node";
  // }
  detailsNodes(element) {
    //console.log(element)
element.fromCm=1;
       interface Description {
      Emetteur: string;
      Entite: string;
      Status: string;
      DateCreation: string;
      Objet: string;
      chemin:string;
    }
    let objet;
    // Initialisation des variables avec des valeurs par défaut si `element` ou ses propriétés sont null
    let emetteurElement = element?.emetteurElement || "N/A";
    let entiteElement = element?.entiteElement || "N/A";
    let status = element?.stats?.label || "N/A";
    let dateCreation = element?.datecreation || "N/A";
    let chemin = element?.path || "N/A";
    
    let lastSlashIndex = chemin.lastIndexOf('/');

// Garder seulement la partie avant le dernier "/"
    let cleanedPath = chemin.slice(0, lastSlashIndex);

    chemin =cleanedPath;

    if(element.description != null && element.description.trim().startsWith("{")){
      let descriptionObj1 = JSON.parse(element?.description);
      objet = descriptionObj1?.Objet || "N/A";
      element.description={};
    }else{
      objet = element?.description || "N/A";
      element.description={};
    }

    // Déclaration de `descriptionObj` avec un typage explicite
    let descriptionObj: Description = {
      Emetteur: emetteurElement,
      Entite: entiteElement,
      Status: status,
      DateCreation: dateCreation,
      Objet: objet,
      chemin:chemin,
    };

    try {
      // Vérification si `element.description` est une chaîne JSON valide
      if (typeof element.description === "string" && element.description.trim().startsWith("{")) {
        descriptionObj = JSON.parse(element.description) as Description; // Type assertion
      } else {
        console.warn("element.description n'est pas un JSON valide. Initialisation à un objet vide.");
      }
    } catch (error) {
      console.error("Erreur lors du parsing de description :", error);
    }

    // Mise à jour des valeurs
    descriptionObj.Emetteur = emetteurElement;
    descriptionObj.Entite = entiteElement;
    descriptionObj.Status = status;
    descriptionObj.DateCreation = dateCreation;
    descriptionObj.Objet = objet;

    // Conversion en JSON et assignation à `element.description`
    
    element.description = JSON.stringify(descriptionObj);
 
    const modalRef = this.modalService.open(DetailsNodeComponent, { keyboard: false, centered: true, backdrop: "static" });
    modalRef.componentInstance.node = element;
    modalRef.componentInstance.mode = "node";

  }

  exportAsDocument() {
    const modalRef = this.modalService.open(ViewerComponent, { keyboard: false, backdrop: "static", size: "lg", windowClass: "my-class" });
    modalRef.componentInstance.id = this.elimination.id
  }

  uploadImage(event: any) {
    if (event.target.files && event.target.files[0]) {
      let reader = new FileReader();

      reader.onload = (event: any) => {
        this.document = event.target.result;
        this.form.controls["data"].setValue(this.document.split(",")[1])
        this.distructionService.VerifyElimination(this.elimination.id, this.form.value).subscribe(response => {
          Swal.fire({
            icon: 'success',
            title: this.translateService.instant("HISTORY.SUCCESS"),
            customClass: {
              confirmButton: 'btn btn-success'
            }
          })
          this.elimination = response
        }, error => {
          Swal.fire({
            icon: 'error',
            title: this.translateService.instant("HISTORY.ERROR"),
            customClass: {
              confirmButton: 'btn btn-danger'
            }
          })
        });
      };

      reader.readAsDataURL(event.target.files[0]);
    }

  }

  markFinish() {
    const swalWithBootstrapButtons = Swal.mixin({
      customClass: {
        confirmButton: 'btn btn-success',
        cancelButton: 'btn btn-danger mr-2'
      },
      buttonsStyling: false
    })
    swalWithBootstrapButtons.fire({
      title: this.translateService.instant("HISTORY.MSGRLIMINATION1"),
      text: this.translateService.instant("HISTORY.MSGRLIMINATION2"),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: this.translateService.instant("HISTORY.CONFIRME1"),
      cancelButtonText: this.translateService.instant("HISTORY.CONFIRME2"),
      reverseButtons: true
    }).then((result) => {
      if (result.isConfirmed) {
        this.distructionService.FinishElimination(this.elimination.id).subscribe(response => {
          Swal.fire({
            icon: 'success',
            title: this.translateService.instant("HISTORY.MSGRLIMINATION3"),
            customClass: {
              confirmButton: 'btn btn-success'
            }
          })
          this.end.emit("ok")
        }, error => {
          Swal.fire({
            icon: 'error',
            title: this.translateService.instant("HISTORY.ERROR"),
            customClass: {
              confirmButton: 'btn btn-danger'
            }
          })
        });

      }
    })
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

  close() {
    this.end.emit("ok")
  }
}
