import { Component, OnInit } from '@angular/core';
import { SubscriptionService } from 'app/services/subscription.service';
import { Subscription } from 'app/models/app-models';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-subscriptions',
  templateUrl: './subscriptions.component.html',
  styleUrls: ['./subscriptions.component.scss']
})
export class SubscriptionsComponent implements OnInit {
  public subscriptions: Subscription[] = [];
  public isModalOpen: boolean = false;
  public isEditMode: boolean = false;
  public currentSubscription: Subscription | null = null;

  constructor(
    private subscriptionService: SubscriptionService,
    private toastr: ToastrService
  ) { }

  ngOnInit(): void {
    this.loadSubscriptions();
  }

  loadSubscriptions() {
    this.subscriptionService.getAllSubscriptions().subscribe({
      next: (data) => this.subscriptions = data,
      error: () => this.toastr.error('Erreur lors du chargement des abonnements')
    });
  }

  openAddModal() {
    this.isEditMode = false;
    this.currentSubscription = null;
    this.isModalOpen = true;
  }

  openEditModal(subscription: Subscription) {
    this.isEditMode = true;
    this.currentSubscription = { ...subscription };
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
    this.currentSubscription = null;
  }

  saveSubscription() {
    if (this.isEditMode && this.currentSubscription?.id) {
      this.subscriptionService.updateSubscription(this.currentSubscription.id, this.currentSubscription).subscribe({
        next: () => {
          this.toastr.success('Abonnement mis à jour avec succès');
          this.loadSubscriptions();
          this.closeModal();
        },
        error: () => this.toastr.error('Erreur lors de la mise à jour de l\'abonnement')
      });
    } else {
      this.subscriptionService.subscribe([this.currentSubscription!.userId]).subscribe({
        next: () => {
          this.toastr.success('Abonnement ajouté avec succès');
          this.loadSubscriptions();
          this.closeModal();
        },
        error: () => this.toastr.error('Erreur lors de l\'ajout de l\'abonnement')
      });
    }
  }

  deleteSubscription(id: number) {
    if (confirm('Voulez-vous vraiment supprimer cet abonnement ?')) {
      this.subscriptionService.deleteSubscription(id).subscribe({
        next: () => {
          this.toastr.success('Abonnement supprimé avec succès');
          this.loadSubscriptions();
        },
        error: () => this.toastr.error('Erreur lors de la suppression de l\'abonnement')
      });
    }
  }
}