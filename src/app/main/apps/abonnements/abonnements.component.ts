import { Component, OnInit, HostListener } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthenticationService } from 'app/auth/service/authentication.service';
import { SubscriptionService } from 'app/services/subscription.service';
import { Subscription, UserProfile } from 'app/models/app-models';
import { ClientService } from 'app/services/client.service';
import { ToastrService } from 'ngx-toastr';
import { forkJoin, of, Observable } from 'rxjs';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CoreTranslationService } from '@core/services/translation.service';
import { locale as français } from 'app/main/pages/i18n/fr';
import { locale as english } from 'app/main/pages/i18n/en';
import { locale as arabic } from 'app/main/pages/i18n/ar';
import { TranslateService } from '@ngx-translate/core';
import { catchError, map, switchMap } from 'rxjs/operators';

@Component({
  selector: 'app-abonnements',
  templateUrl: './abonnements.component.html',
  styleUrls: ['./abonnements.component.scss']
})
export class AbonnementsComponent implements OnInit {
  public viewMode: 'list' | 'grid' = 'grid';
  public searchTerm: string = '';
  public selectedStatus: '' | 'ACTIVE' | 'CANCELLED' | 'EXPIRED' = '';
  public isMobile: boolean = false;
  public loading: boolean = false;
  public abonnements: Subscription[] = [];

  // Modal (add/edit)
  public isModalOpen = false;
  public isEditMode = false;
  public currentSubscription: Subscription | null = null;
  public subForm: FormGroup;
  public clients: any[] = []; // Used for clients dropdown
  public plans: any[] = [];
  public availableClients: any[] = [];
  public latestPlans: any[] = [];
  public statuses = [
    { id: 'ACTIVE', label: 'ABONNEMENTS.ACTIVE' },
    { id: 'CANCELLED', label: 'ABONNEMENTS.CANCELLED' },
    { id: 'EXPIRED', label: 'ABONNEMENTS.EXPIRED' },
  ];

  // Details Modal
  public showDetailsModal: boolean = false;
  public selectedSubscription: any = null;

  // Pagination
  public currentPage: number = 1;
  public pageSize: number = 8;
  public totalPages: number = 1;
  public today: Date = new Date();

  private isClientStatutActive(client: any): boolean {
    const statut = client?.statut;

    if (statut === undefined || statut === null || statut === '') {
      return true;
    }

    if (typeof statut === 'boolean') {
      return statut;
    }

    const normalized = String(statut).trim().toUpperCase();
    const inactiveValues = ['INACTIVE', 'DESACTIVE', 'DÉSACTIVÉ', 'DÉSACTIVEE', 'DESACTIVEE', 'DISABLED', 'FALSE', '0'];

    return !inactiveValues.includes(normalized);
  }

  private updateAvailableClients(): void {
    const activeClients = this.clients.filter(client => this.isClientStatutActive(client));

    const selectedClientId = Number(this.subForm?.get('clientId')?.value || this.currentSubscription?.clientId || 0);
    if (selectedClientId) {
      const alreadyIncluded = activeClients.some(client => Number(client.id) === selectedClientId);
      if (!alreadyIncluded) {
        const selectedClient = this.clients.find(client => Number(client.id) === selectedClientId);
        if (selectedClient) {
          this.availableClients = [...activeClients, selectedClient];
          return;
        }
      }
    }

    this.availableClients = activeClients;
  }

  private updateLatestPlans(): void {
    const selectedPlanIds: number[] = (this.subForm?.get('planIds')?.value || []).map(id => Number(id));

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    this.latestPlans = this.plans
      .filter(plan => {
        const isSelected = selectedPlanIds.includes(Number(plan.id));
        if (isSelected) return true;

        if (!plan.active) return false;
        if (plan.commercialEndDate) {
          const cEnd = new Date(plan.commercialEndDate);
          cEnd.setHours(0, 0, 0, 0);
          if (today > cEnd) return false;
        }
        if (plan.commercialStartDate) {
          const cStart = new Date(plan.commercialStartDate);
          cStart.setHours(0, 0, 0, 0);
          if (today < cStart) return false;
        }
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  get isClient(): boolean {
    const user = this.authService.currentUserValue;
    return user && ((user.role as any) === 'CLIENT' || (user.role as any) === 'ROLE_USER');
  }

  public hasPermission(permission: string): boolean {
    const user = this.authService.currentUserValue;
    if (!user) return false;

    const role = user.role ? (typeof user.role === 'string' ? user.role : (user.role as any).name) : '';
    if (role === 'ADMIN') return true;

    return user.permissions ? user.permissions.includes(permission) : false;
  }

  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    this.checkScreenSize();
  }

  constructor(
    private subscriptionService: SubscriptionService,
    private clientService: ClientService,
    private authService: AuthenticationService,
    private _route: ActivatedRoute,
    private toastr: ToastrService,
    private fb: FormBuilder,
    private _coreTranslationService: CoreTranslationService,
    private translateService: TranslateService
  ) {
    this._coreTranslationService.translate(français, english, arabic);
    this.subForm = this.fb.group({
      clientId: [null, [Validators.required, Validators.min(1)]],
      planIds: [[], [Validators.required]],
      startDate: [null, Validators.required],
      status: ['ACTIVE', Validators.required]
    });
  }

  ngOnInit(): void {
    this.checkScreenSize();
    this.loadSubscriptions();
    this.handleQueryParams();
    this.subForm.get('clientId')?.valueChanges.subscribe(() => this.updateAvailableClients());
    this.subForm.get('planIds')?.valueChanges.subscribe(() => this.updateLatestPlans());
  }

  private handleQueryParams() {
    this._route.queryParams.subscribe(params => {
      if (params['action'] === 'add') {
        this.applyOrderParams(params);
      }
    });
  }

  private applyOrderParams(params: any) {
    this.openAddModal();
    const patchData: any = {};
    if (params['planIds']) {
      patchData.planIds = params['planIds'].split(',').map(Number);
    }
    patchData.startDate = new Date().toISOString().substring(0, 10);
    this.subForm.patchValue(patchData);
  }

  openAddModal(): void {
    this.isEditMode = false;
    this.currentSubscription = null;
    this.subForm.reset({
      status: 'ACTIVE',
      startDate: new Date().toISOString().substring(0, 10),
      planIds: []
    });

    const currentUser = this.authService.currentUserValue;
    if (this.isClient && currentUser) {
      this.subForm.patchValue({ clientId: currentUser.id });
    }

    this.updateAvailableClients();
    this.updateLatestPlans();

    this.isModalOpen = true;
  }

  openEditModal(sub: Subscription): void {
    this.isEditMode = true;
    this.currentSubscription = { ...sub };

    const planIds = sub.plans ? sub.plans.map(p => p.id) : [];

    this.subForm.patchValue({
      clientId: sub.clientId,
      planIds: planIds,
      startDate: sub.startDate ? (sub.startDate as any).toString().substring(0, 10) : null,
      status: this.getEffectiveSubscriptionStatus(sub)
    });

    this.updateAvailableClients();
    this.updateLatestPlans();
    this.isModalOpen = true;
  }

  closeModal(): void {
    this.isModalOpen = false;
    this.currentSubscription = null;
    this.subForm.reset();
  }

  openDetailsSubscription(sub: any): void {
    this.selectedSubscription = sub;
    this.showDetailsModal = true;
  }

  closeDetailsSubscription(): void {
    this.showDetailsModal = false;
    this.selectedSubscription = null;
  }

  saveSubscription(): void {
    if (this.subForm.invalid) {
      this.toastr.error(this.translateService.instant('ABONNEMENTS.REQUIRED_FIELDS'), this.translateService.instant('COMMON.WARNING'));
      return;
    }

    const { clientId, planIds, startDate, status } = this.subForm.value;

    const plansPayload = (planIds || []).map(id => ({ id: Number(id) }));

    const payload: any = {
      clientId: Number(clientId),
      plans: plansPayload,
      status: status,
      startDate: startDate
    };

    if (this.isEditMode && this.currentSubscription?.id) {
      this.subscriptionService.updateSubscription(this.currentSubscription.id, payload).subscribe({
        next: () => {
          this.toastr.success(this.translateService.instant('ABONNEMENTS.SAVE_SUCCESS'), this.translateService.instant('COMMON.SUCCESS'));
          this.loadSubscriptions();
          this.closeModal();
        },
        error: (err) => {
          console.error('Update error:', err);
          this.toastr.error(this.translateService.instant('ABONNEMENTS.UPDATE_ERROR'), this.translateService.instant('COMMON.ERROR'));
        }
      });
      return;
    }

    // Create Subscription
    this.subscriptionService.createSubscription(payload).subscribe({
      next: () => {
        this.toastr.success(this.translateService.instant('ABONNEMENTS.CREATE_SUCCESS'), this.translateService.instant('COMMON.SUCCESS'));
        this.loadSubscriptions();
        this.closeModal();
      },
      error: (err) => {
        console.error('Creation error:', err);
        const detailedError = err.error?.message || err.error?.error || this.translateService.instant("ABONNEMENTS.CREATE_ERROR");
        this.toastr.error(detailedError, this.translateService.instant('COMMON.ERROR'));
      }
    });
  }

  // Checkbox helpers
  isPlanSelected(planId: number): boolean {
    const selectedIds = this.subForm.get('planIds')?.value || [];
    return selectedIds.includes(planId);
  }

  onPlanToggle(planId: number): void {
    const planIdsControl = this.subForm.get('planIds');
    let currentIds = [...(planIdsControl?.value || [])];

    if (currentIds.includes(planId)) {
      currentIds = currentIds.filter(id => id !== planId);
    } else {
      currentIds.push(planId);
    }

    planIdsControl?.setValue(currentIds);
    planIdsControl?.markAsDirty();
  }

  private checkScreenSize() {
    this.isMobile = window.innerWidth < 992;
  }

  loadSubscriptions() {
    this.loading = true;

    const clientStream = this.clientService.getAllClients();
    const subStream = this.subscriptionService.getAllSubscriptions();

    forkJoin({
      subscriptions: subStream,
      clients: clientStream,
      plans: this.subscriptionService.getAllPlans()
    }).pipe(
      switchMap(data =>
        this.persistExpiredStatuses(data.subscriptions).pipe(map(() => data))
      )
    ).subscribe({
      next: (data) => {
        const clientsMap = new Map<number, any>(data.clients.map(c => [c.id!, c]));
        const subscriptionsWithComputedStatus = data.subscriptions.map((sub: any) => ({
          ...sub,
          status: this.getEffectiveSubscriptionStatus(sub)
        }));

        this.abonnements = subscriptionsWithComputedStatus.map((sub: any) => {
          return {
            ...sub,
            clientInfo: clientsMap.get(sub.clientId || sub.userId),
          };
        });

        this.clients = data.clients;
        this.plans = data.plans;
        this.updateAvailableClients();
        this.updateLatestPlans();

        this.updateTotalPages();
        this.loading = false;
      },
      error: (error) => {
        console.error('Core loading error', error);
        this.toastr.error(this.translateService.instant('ABONNEMENTS.LOAD_ERROR'), this.translateService.instant('COMMON.ERROR'));
        this.loading = false;
      }
    });
  }

  private persistExpiredStatuses(subscriptions: Subscription[]): Observable<any> {
    const subscriptionsToExpire = (subscriptions || []).filter(sub => {
      const status = String(sub?.status || '').toUpperCase();
      return !!sub?.id && status !== 'CANCELLED' && status !== 'EXPIRED' && this.isSubscriptionExpired(sub);
    });

    if (!subscriptionsToExpire.length) {
      return of(null);
    }

    const requests = subscriptionsToExpire.map(sub => {
      const payload = {
        clientId: Number((sub as any).clientId || (sub as any).userId),
        plans: (sub.plans || []).map((p: any) => ({ id: Number(p.id) })),
        startDate: this.toDateInputValue(sub.startDate),
        status: 'EXPIRED' as const
      };

      return this.subscriptionService.updateSubscription(sub.id!, payload as any).pipe(
        catchError(error => {
          console.error(`Failed to persist EXPIRED status for subscription #${sub.id}`, error);
          return of(null);
        })
      );
    });

    return forkJoin(requests);
  }

  updateTotalPages() {
    this.totalPages = Math.ceil(this.abonnements.length / this.pageSize);
  }

  get filteredAbonnements() {
    const normalizedSearch = this.searchTerm.trim().toLowerCase();

    let filtered = this.abonnements.filter(sub => {
      const effectiveStatus = this.getEffectiveSubscriptionStatus(sub);
      const statusMatch = !this.selectedStatus || effectiveStatus === this.selectedStatus;

      if (!normalizedSearch) {
        return statusMatch;
      }

      const searchMatch =
        (sub as any).clientInfo?.nom?.toLowerCase().includes(normalizedSearch) ||
        (sub as any).clientInfo?.email?.toLowerCase().includes(normalizedSearch) ||
        sub.plans?.some(p => (p.name || '').toLowerCase().includes(normalizedSearch));

      return statusMatch && !!searchMatch;
    });

    this.totalPages = Math.max(1, Math.ceil(filtered.length / this.pageSize));
    if (this.currentPage > this.totalPages) {
      this.currentPage = this.totalPages;
    }

    // Pagination logic
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    return filtered.slice(startIndex, endIndex);
  }

  setPage(page: number) {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  get pagesArray() {
    return Array(this.totalPages).fill(0).map((x, i) => i + 1);
  }

  // Delete Integration
  public showDeleteModal: boolean = false;
  private subIdToDelete: number | null = null;
  public isDeleting: boolean = false;

  confirmDelete(id: number) {
    this.subIdToDelete = id;
    this.showDeleteModal = true;
  }

  cancelDelete() {
    this.showDeleteModal = false;
    this.subIdToDelete = null;
  }

  deleteSubscriptionExec() {
    if (this.subIdToDelete) {
      this.isDeleting = true;
      this.subscriptionService.deleteSubscription(this.subIdToDelete).subscribe({
        next: () => {
          this.toastr.success(this.translateService.instant('ABONNEMENTS.DELETE_SUCCESS'), this.translateService.instant('COMMON.SUCCESS'));
          this.loadSubscriptions();
          this.cancelDelete();
          this.isDeleting = false;
        },
        error: () => {
          this.toastr.error(this.translateService.instant('ABONNEMENTS.DELETE_ERROR'), this.translateService.instant('COMMON.ERROR'));
          this.isDeleting = false;
        }
      });
    }
  }

  public getClientStatut(client: any): boolean {
    return this.isClientStatutActive(client);
  }

  private isSubscriptionExpired(sub: any): boolean {
    if (!sub?.endDate) {
      return false;
    }

    const endDate = new Date(sub.endDate);
    if (isNaN(endDate.getTime())) {
      return false;
    }

    // Subscription expires after the whole end day passes.
    endDate.setHours(23, 59, 59, 999);
    return new Date() > endDate;
  }

  private toDateInputValue(value: any): string {
    if (!value) {
      return '';
    }
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      return '';
    }
    return date.toISOString().substring(0, 10);
  }

  public getEffectiveSubscriptionStatus(sub: any): string {
    const currentStatus = String(sub?.status || '').toUpperCase();
    if (currentStatus === 'CANCELLED') {
      return 'CANCELLED';
    }

    if (this.isSubscriptionExpired(sub)) {
      return 'EXPIRED';
    }

    return currentStatus || 'ACTIVE';
  }

  trackByClient(item: any): number | string {
    return item?.id ?? item?.email;
  }

  trackByPlan(item: any): number | string {
    return item?.id ?? item?.name;
  }
}
