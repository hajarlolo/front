import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { Payment } from '../models/app-models';

@Injectable({
    providedIn: 'root'
})
export class PaymentService {
    private apiUrl = `${environment.apiUrl}/payments`;

    constructor(private http: HttpClient) { }

    createPaymentIntent(subscriptionId: number): Observable<Payment> {
        return this.http.post<Payment>(`${this.apiUrl}/create-intent`, { subscriptionId });
    }

    confirmPayment(paymentId: number, transactionId: string): Observable<Payment> {
        return this.http.post<Payment>(`${this.apiUrl}/confirm`, { paymentId, transactionId });
    }

    getPaymentHistory(): Observable<Payment[]> {
        return this.http.get<Payment[]>(`${this.apiUrl}/history`);
    }

    getPaymentById(id: number): Observable<Payment> {
        return this.http.get<Payment>(`${this.apiUrl}/${id}`);
    }

    getAllPayments(): Observable<Payment[]> {
        return this.http.get<Payment[]>(this.apiUrl);
    }
}
