import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { Subscription, SubscriptionPlan } from '../models/app-models';

@Injectable({
    providedIn: 'root'
})
export class SubscriptionService {
    private apiUrl = `${environment.apiUrl}/subscriptions`;

    constructor(private http: HttpClient) { }

    // Plans
    getAllPlans(): Observable<SubscriptionPlan[]> {
        return this.http.get<SubscriptionPlan[]>(`${this.apiUrl}/plans`);
    }

    getPlanById(id: number): Observable<SubscriptionPlan> {
        return this.http.get<SubscriptionPlan>(`${this.apiUrl}/plans/${id}`);
    }

    createPlan(plan: SubscriptionPlan): Observable<SubscriptionPlan> {
        return this.http.post<SubscriptionPlan>(`${this.apiUrl}/plans`, plan);
    }

    updatePlan(id: number, plan: SubscriptionPlan): Observable<SubscriptionPlan> {
        return this.http.put<SubscriptionPlan>(`${this.apiUrl}/plans/${id}`, plan);
    }

    togglePlanStatus(id: number, active: boolean): Observable<SubscriptionPlan> {
        return this.http.patch<SubscriptionPlan>(`${this.apiUrl}/plans/${id}/status?active=${active}`, {});
    }

    deletePlan(id: number): Observable<any> {
        return this.http.delete<any>(`${this.apiUrl}/plans/${id}`);
    }

    // Subscriptions
    getCurrentSubscription(): Observable<Subscription> {
        return this.http.get<Subscription>(`${this.apiUrl}/current`);
    }

    getSubscriptionHistory(): Observable<Subscription[]> {
        return this.http.get<Subscription[]>(`${this.apiUrl}/history`);
    }

    subscribe(planIds: number[]): Observable<Subscription> {
        return this.http.post<Subscription>(`${this.apiUrl}/subscribe`, { planIds });
    }

    renewSubscription(id: number): Observable<Subscription> {
        return this.http.put<Subscription>(`${this.apiUrl}/${id}/renew`, {});
    }

    cancelSubscription(id: number): Observable<Subscription> {
        return this.http.put<Subscription>(`${this.apiUrl}/${id}/cancel`, {});
    }

    // Admin CRUD for all subscriptions
    getAllSubscriptions(): Observable<Subscription[]> {
        return this.http.get<Subscription[]>(this.apiUrl);
    }

    getSubscriptionById(id: number): Observable<Subscription> {
        return this.http.get<Subscription>(`${this.apiUrl}/${id}`);
    }

    createSubscription(subscription: Partial<Subscription>): Observable<Subscription> {
        return this.http.post<Subscription>(this.apiUrl, subscription);
    }

    updateSubscription(id: number, subscription: Partial<Subscription>): Observable<Subscription> {
        return this.http.put<Subscription>(`${this.apiUrl}/${id}`, subscription);
    }

    deleteSubscription(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }
}
