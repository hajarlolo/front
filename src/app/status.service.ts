import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Status } from './interfaces/status';
import { environment } from 'environments/environment';


@Injectable({
  providedIn: 'root'
})
export class StatusService {
  url = environment.apiUrl
  constructor(private http:HttpClient) { }

  getAll(){
    return this.http.get<Status[]>(`${this.url}/status`)
  }

  getAllPage(pagination) {
    return this.http.get<Status[]>(`${this.url}/status/page?page=${pagination.page}&size=${pagination.pageSize}`)
  }


  getStatu(name){
    return this.http.get<Status>(`${this.url}/status/${name}`)
  }

  // private header=new HttpHeaders({"content-type":"application/json"})

  update(name:string,status:Status){ 
    return this.http.put(`${this.url}/edit-status/${name}`,status)
  }

  add(status:Status){
    return this.http.post<Status>(`${this.url}/addstatus`,status)
  }

  delete(nom:string){
    return this.http.delete(`${this.url}/delete_status/${nom}`)
  }
}
