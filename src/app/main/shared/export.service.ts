import { Injectable } from '@angular/core';
import * as FileSaver from 'file-saver';

const EXCEL_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8';
const EXCEL_EXTENSION = '.xlsx';

@Injectable({
  providedIn: 'root'
})
export class ExportService {




  constructor() { }

  saveAsExcelFile(data: any, fileName: string, ext = EXCEL_EXTENSION): void {
    // console.log(data, fileName, ext);

    FileSaver.saveAs(data, fileName + '_export_' + new Date().getTime() + ext);
  }

}
