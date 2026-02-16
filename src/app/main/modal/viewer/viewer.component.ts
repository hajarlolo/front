import { Component, Input, OnInit } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { DistructionService } from 'app/main/distruction/distruction.service';
import { environment } from 'environments/environment';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-viewer',
  templateUrl: './viewer.component.html',
  styleUrls: ['./viewer.component.scss']
})
export class ViewerComponent implements OnInit {

  @Input() id;
  src: String;
  clicked1 = false
  binarySrc
  constructor(public modal: NgbActiveModal, private service: DistructionService) { }

  ngOnInit(): void {
    this.service.getFile(this.id).subscribe((response: String) => {
      this.src = response["file"];
      this.binarySrc = this.base64ToArrayBuffer(this.src);
    })

  }


  base64ToArrayBuffer(base64) {
    var binary_string = base64.replace(/\\n/g, '');
    binary_string = window.atob(base64);
    var len = binary_string.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = binary_string.charCodeAt(i);
    }
    return bytes.buffer;
  }

  exportAsDocument() {

    this.b64toBlob(this.src, "application/pdf").subscribe((res: any) => {
      const blobUrl = URL.createObjectURL(res);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = environment.title3;
      link.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, view: window })
      );
      this.clicked1 = false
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
