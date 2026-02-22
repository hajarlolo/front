import { Component, OnInit, HostListener } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthenticationService } from 'app/auth/service/authentication.service';
import { SubscriptionService } from 'app/services/subscription.service';
import { Subscription, UserProfile } from 'app/models/app-models';
import { ClientService } from 'app/services/client.service';
import { ToastrService } from 'ngx-toastr';
import { forkJoin, BehaviorSubject, of } from 'rxjs';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CoreTranslationService } from '@core/services/translation.service';
import { locale as français } from 'app/main/pages/i18n/fr';
import { locale as english } from 'app/main/pages/i18n/en';
import { locale as arabic } from 'app/main/pages/i18n/ar';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-abonnements',
  templateUrl: './abonnements.component.html',
  styleUrls: ['./abonnements.component.scss']
})
export class AbonnementsComponent implements OnInit {
  public viewMode: 'list' | 'grid' = 'grid';
  public searchTerm: string = '';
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

  // Details Modal
  public showDetailsModal: boolean = false;
  public selectedSubscription: any = null;

  // Inline Form feedback
  public formMessage: { type: 'success' | 'danger', text: string } | null = null;

  // Pagination
  public currentPage: number = 1;
  public pageSize: number = 10;
  public totalPages: number = 1;
  public today: Date = new Date();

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
      planIds: [[], [Validators.required]], // Changed to multiple IDs
      // nbuser removed
      autoRenew: [false],
      startDate: [null, Validators.required],
      // endDate removed as it is calculated by backend
      status: ['ACTIVE', Validators.required]
    });
  }

  ngOnInit(): void {
    this.checkScreenSize();
    this.loadSubscriptions();
    this.handleQueryParams();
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
      // Assuming params pass comma separated string if multiple
      patchData.planIds = params['planIds'].split(',').map(Number);
    }
    // Logic for currentUser if needed, but now we select clients
    // const currentUser = this.authService.currentUserValue;
    // if (currentUser) {
    //   patchData.clientId = currentUser.id;
    // }
    patchData.startDate = new Date().toISOString().substring(0, 10);
    this.subForm.patchValue(patchData);
  }

  openAddModal(): void {
    this.formMessage = null;
    this.isEditMode = false;
    this.currentSubscription = null;
    this.subForm.reset({
      status: 'ACTIVE',
      autoRenew: false,
      startDate: new Date().toISOString().substring(0, 10),
      planIds: []
    });

    // Auto-fill clientId if current user is a Client (ROLE_USER or CLIENT)
    const currentUser = this.authService.currentUserValue;
    if (this.isClient && currentUser) {
      this.subForm.patchValue({ clientId: currentUser.id });
    }

    this.isModalOpen = true;
  }

  openEditModal(sub: Subscription): void {
    this.formMessage = null;
    this.isEditMode = true;
    this.currentSubscription = { ...sub };

    const planIds = sub.plans ? sub.plans.map(p => p.id) : [];

    this.subForm.patchValue({
      clientId: sub.clientId, // Updated to use clientId from interface
      planIds: planIds,
      autoRenew: sub.autoRenew,
      startDate: sub.startDate ? (sub.startDate as any).toString().substring(0, 10) : null,
      status: sub.status
    });
    this.isModalOpen = true;
  }

  closeModal(): void {
    this.isModalOpen = false;
    this.currentSubscription = null;
    this.formMessage = null;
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

  showHistoryToast() {
    this.toastr.info(this.translateService.instant('ABONNEMENTS.HISTORY_TOAST'), 'Info');
  }

  saveSubscription(): void {
    this.formMessage = null;
    if (this.subForm.invalid) {
      this.formMessage = { type: 'danger', text: this.translateService.instant('ABONNEMENTS.REQUIRED_FIELDS') };
      this.toastr.error(this.translateService.instant('ABONNEMENTS.REQUIRED_FIELDS'), this.translateService.instant('COMMON.WARNING'));
      return;
    }

    const { clientId, planIds, autoRenew, startDate, status } = this.subForm.value;

    const plansPayload = (planIds || []).map(id => ({ id: Number(id) }));

    const payload: any = {
      clientId: Number(clientId),
      plans: plansPayload,
      autoRenew: !!autoRenew,
      status: status,
      startDate: startDate
      // endDate removed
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
        this.formMessage = { type: 'success', text: this.translateService.instant('ABONNEMENTS.CREATE_SUCCESS_MSG') };
        setTimeout(() => {
          this.loadSubscriptions();
          this.closeModal();
        }, 1500);
      },
      error: (err) => {
        console.error('Creation error:', err);
        const detailedError = err.error?.message || err.error?.error || this.translateService.instant("ABONNEMENTS.CREATE_ERROR");
        this.formMessage = { type: 'danger', text: detailedError };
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

    // We fetch Clients now instead of Users
    const clientStream = this.clientService.getAllClients();

    // For subscriptions, admin sees all, client sees theirs (if client portal exists)
    // Assuming this component is admin side mainly given CRUD
    const subStream = this.subscriptionService.getAllSubscriptions();

    forkJoin({
      subscriptions: subStream,
      clients: clientStream,
      plans: this.subscriptionService.getAllPlans()
    }).subscribe({
      next: (data) => {
        // Map clients to 'clientInfo' property for display
        const clientsMap = new Map<number, any>(data.clients.map(c => [c.id!, c]));

        this.abonnements = data.subscriptions.map((sub: any) => {
          return {
            ...sub,
            clientInfo: clientsMap.get(sub.clientId || sub.userId),
          };
        });

        this.clients = data.clients;
        this.plans = data.plans;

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

  /**
   * Filtered plans list showing only the latest/active version of each offer group.
   * Used in the "Create Subscription" modal.
   */
  get latestPlans(): any[] {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Filter plans based on commercial dates
    // Rule: available if today <= commercial_end_date (if set)
    // Also likely filtered by active status generally, but let's focus on commercial dates first.

    const validPlans = this.plans.filter(plan => {
      if (!plan.active) return false;
      if (plan.commercialEndDate) {
        const cEnd = new Date(plan.commercialEndDate);
        cEnd.setHours(0, 0, 0, 0);
        if (today > cEnd) return false; // Expired
      }
      // Assuming commercialStartDate check is also good practice if it exists
      if (plan.commercialStartDate) {
        const cStart = new Date(plan.commercialStartDate);
        cStart.setHours(0, 0, 0, 0);
        if (today < cStart) return false; // Not yet executed
      }
      return true;
    });

    const groups = new Map<number, any[]>();

    validPlans.forEach(plan => {
      const groupId = plan.rootId || plan.id;
      if (!groups.has(groupId)) {
        groups.set(groupId, []);
      }
      groups.get(groupId)?.push(plan);
    });

    const representatives: any[] = [];

    groups.forEach((groupPlans) => {
      // 1. Try to find the ACTIVE plan (already filtered above? "active" field might mean "published")
      // If multiple versions are valid, we usually pick the latest one or the one marked active.

      // Sort by version descending to get latest
      groupPlans.sort((a, b) => {
        const vA = parseInt((a.version || '0').toString().replace(/\D/g, ''), 10) || 0;
        const vB = parseInt((b.version || '0').toString().replace(/\D/g, ''), 10) || 0;
        return vB - vA;
      });

      if (groupPlans.length > 0) {
        representatives.push(groupPlans[0]);
      }
    });

    return representatives.sort((a, b) => a.name.localeCompare(b.name));
  }

  updateTotalPages() {
    this.totalPages = Math.ceil(this.abonnements.length / this.pageSize);
  }

  get filteredAbonnements() {
    let filtered = this.abonnements;
    if (this.searchTerm) {
      filtered = this.abonnements.filter(sub =>
        (sub as any).clientInfo?.nom?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        (sub as any).clientInfo?.email?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        sub.plans?.some(p => (p.name || '').toLowerCase().includes(this.searchTerm.toLowerCase()))
      );
    }
    this.totalPages = Math.ceil(filtered.length / this.pageSize);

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

  deleteSubscription(id: number) {
    if (confirm(this.translateService.instant('ABONNEMENTS.DELETE_CONFIRM'))) {
      this.subscriptionService.deleteSubscription(id).subscribe({
        next: () => {
          this.toastr.success(this.translateService.instant('ABONNEMENTS.DELETE_SUCCESS'), this.translateService.instant('COMMON.SUCCESS'));
          this.loadSubscriptions();
        },
        error: () => this.toastr.error(this.translateService.instant('ABONNEMENTS.DELETE_ERROR'), this.translateService.instant('COMMON.ERROR'))
      });
    }
  }
}
