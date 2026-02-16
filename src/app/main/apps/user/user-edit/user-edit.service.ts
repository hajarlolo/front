import { query } from '@angular/animations';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, OnInit } from '@angular/core';
import { ActivatedRoute, ActivatedRouteSnapshot, Resolve, RouterStateSnapshot } from '@angular/router';
import { environment } from 'environments/environment';

// import { BehaviorSubject, Observable } from 'rxjs';

@Injectable()
export class UserEditService implements OnInit {
  // public apiData: any;
  // public onUserEditChanged: BehaviorSubject<any>;

  /**
   * Constructor
   *
   * @param {HttpClient} _httpClient
   */
  id:number
  ngOnInit(){
     
  }
  constructor(private _httpClient: HttpClient,private route: ActivatedRoute) {
    // Set the defaults
  
    
    // this.onUserEditChanged = new BehaviorSubject({});
  }
  

  /**
   * Resolver
   *
   * @param {ActivatedRouteSnapshot} route
   * @param {RouterStateSnapshot} state
   * @returns {Observable<any> | Promise<any> | any}
   */
  // resolve(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<any> | Promise<any> | any {
    
  //     new Promise<void>((resolve, reject) => {
        
  //       Promise.all([this.getApiData()]).then(() => {
  //         resolve();
  //       }, reject);
  //     });
    
  // }



  /**
   * Get API Data
   */
  private header=new HttpHeaders({"content-type":"application/json"})
  // getApiData(id:number): Promise<any[]> {
  //   return new Promise((resolve, reject) => {
 

  //     this._httpClient.get('http://localhost:8080/users/'+id).subscribe((response: any) => {

        
  //       this.apiData = response.content;
  //       this.onUserEditChanged.next(response.content);
        
        
  //       resolve(response);
  //     }, reject);
  //   });
  // }

  getUser(id:number){
    return this._httpClient.get(environment.apiUrl + `/users/${id}`)
  }

  updatePassword(form) {
    return this._httpClient.post(environment.apiUrl + `/user/updatepass`, form)
  }

}
