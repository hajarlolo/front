import { Component, OnInit, HostListener } from '@angular/core';
import { SubscriptionService } from 'app/services/subscription.service';
import { TechnologyService } from 'app/services/technology.service';
import { SubscriptionPlan, Technology } from 'app/models/app-models';
import { ToastrService } from 'ngx-toastr';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthenticationService } from 'app/auth/service/authentication.service';
import Swal from 'sweetalert2';
import { CoreTranslationService } from '@core/services/translation.service';
import { locale as français } from 'app/main/pages/i18n/fr';
import { locale as english } from 'app/main/pages/i18n/en';
import { locale as arabic } from 'app/main/pages/i18n/ar';
import { TranslateService } from '@ngx-translate/core';

@Component({
    selector: 'app-offres',
    templateUrl: './offres.component.html',
    styleUrls: ['./offres.component.scss']
})
export class OffresComponent implements OnInit {
    public offers: SubscriptionPlan[] = [];
    public technologies: Technology[] = [];
    public searchTerm: string = '';
    public isMobile: boolean = false;
    public loading: boolean = false;
    public isModalOpen: boolean = false;
    public isEditMode: boolean = false;
    public viewMode: 'list' | 'grid' = 'grid';
    public currentPlan: SubscriptionPlan | null = null;

    public planForm: FormGroup;
    public activeFilter: 'ACTIVE' | 'ARCHIVED' = 'ACTIVE';

    // Detail Modal
    public isDetailModalOpen: boolean = false;
    public selectedOffer: SubscriptionPlan | null = null;

    // Pagination
    public currentPage: number = 1;
    public pageSize: number = 8;
    public totalPages: number = 1;

    public types: string[] = ['Fonctionnel', 'Test'];
    public latestTechnologies: Technology[] = [];
    public statusOptions = [
        { value: true, label: 'OFFRES.ACTIVE' },
        { value: false, label: 'OFFRES.ARCHIVED' }
    ];

    @HostListener('window:resize', ['$event'])
    onResize(event: any) {
        this.checkScreenSize();
    }

    constructor(
        private subscriptionService: SubscriptionService,
        private technologyService: TechnologyService,
        private toastr: ToastrService,
        private fb: FormBuilder,
        private _authService: AuthenticationService,
        private _coreTranslationService: CoreTranslationService,
        private translateService: TranslateService
    ) {
        this._coreTranslationService.translate(français, english, arabic);
        this.planForm = this.fb.group({
            name: ['', Validators.required],
            description: ['', Validators.required],
            price: [0, [Validators.required, Validators.min(0)]],
            duration: [30, [Validators.required, Validators.min(1)]],
            active: [true],
            nbuser: [0],
            commercialStartDate: [null], // Optional
            commercialEndDate: [null],   // Optional
            type: ['', Validators.required],
            technologyId: [null, Validators.required]
        });
    }

    public hasPermission(permission: string): boolean {
        const user = this._authService.currentUserValue;
        if (!user) return false;

        const role = user.role ? (typeof user.role === 'string' ? user.role : (user.role as any).name) : '';
        if (role === 'ADMIN') return true;

        return user.permissions ? user.permissions.includes(permission) : false;
    }

    ngOnInit(): void {
        this.checkScreenSize();
        this.loadPlans();
        this.loadTechnologies();
        this.planForm.get('technologyId')?.valueChanges.subscribe(() => this.updateLatestTechnologies());
    }

    private checkScreenSize() {
        this.isMobile = window.innerWidth < 992;
    }

    loadTechnologies() {
        this.technologyService.getAll().subscribe({
            next: (data) => {
                this.technologies = data;
                this.updateLatestTechnologies();
            },
            error: () => this.toastr.error(this.translateService.instant('TECHNOLOGIES.LOAD_ERROR'), this.translateService.instant('COMMON.ERROR'))
        });
    }

    updateLatestTechnologies(): void {
        const currentTechId = this.planForm.get('technologyId')?.value;

        this.latestTechnologies = this.technologies
            .filter(t => t.disponible || (currentTechId && t.id == currentTechId))
            .sort((a, b) => a.nom.localeCompare(b.nom));
    }

    loadPlans() {
        this.loading = true;
        this.subscriptionService.getAllPlans().subscribe({
            next: (data) => {
                this.offers = data;
                this.updateTotalPages();
                this.loading = false;
            },
            error: (error) => {
                this.toastr.error(this.translateService.instant('OFFRES.LOAD_ERROR'), this.translateService.instant('COMMON.ERROR'));
                this.loading = false;
            }
        });
    }

    /**
     * Helper to check if a plan is commercially expired.
     */
    public isExpired(plan: SubscriptionPlan): boolean {
        if (!plan.commercialEndDate) return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const cEnd = new Date(plan.commercialEndDate);
        cEnd.setHours(0, 0, 0, 0);
        return today > cEnd;
    }

    get filteredOffers(): SubscriptionPlan[] {
        let filtered = this.offers;

        // Status Filter
        if (this.activeFilter === 'ACTIVE') {
            filtered = filtered.filter(p => p.active && !this.isExpired(p));
        } else {
            filtered = filtered.filter(p => !p.active || this.isExpired(p));
        }

        // Search Filter
        const search = this.searchTerm.toLowerCase();
        if (search) {
            filtered = filtered.filter(offer =>
                (offer.name || '').toLowerCase().includes(search) ||
                (offer.price || 0).toString().includes(search) ||
                (offer.duration || 0).toString().includes(search) ||
                (offer.technology?.nom || '').toLowerCase().includes(search)
            );
        }

        this.totalPages = Math.ceil(filtered.length / this.pageSize);

        if (this.currentPage > this.totalPages) {
            this.currentPage = this.totalPages || 1;
        }

        const startIndex = (this.currentPage - 1) * this.pageSize;
        const endIndex = startIndex + this.pageSize;
        return filtered.slice(startIndex, endIndex);
    }

    updateTotalPages() {
        this.totalPages = Math.ceil(this.offers.length / this.pageSize);
    }

    setPage(page: number) {
        if (page >= 1 && page <= this.totalPages) {
            this.currentPage = page;
        }
    }

    get pagesArray() {
        return Array(this.totalPages).fill(0).map((x, i) => i + 1);
    }

    openAddModal() {
        this.isEditMode = false;
        this.currentPlan = null;
        this.planForm.reset({
            name: '',
            description: '',
            price: 0,
            duration: 30,
            active: true,
            nbuser: 0,
            commercialStartDate: null,
            commercialEndDate: null,
            type: '',
            technologyId: null
        });
        this.updateLatestTechnologies();
        this.isModalOpen = true;
    }

    openEditModal(plan: SubscriptionPlan) {
        this.isEditMode = true;
        this.currentPlan = plan;

        // Map technology to its ID
        const techId = plan.technology ? plan.technology.id : null;

        this.planForm.patchValue({
            name: plan.name,
            description: plan.description,
            price: plan.price,
            duration: plan.duration,
            active: plan.active,
            nbuser: plan.nbuser,
            type: plan.type,
            commercialStartDate: plan.commercialStartDate ? (plan.commercialStartDate as any).toString().substring(0, 10) : null,
            commercialEndDate: plan.commercialEndDate ? (plan.commercialEndDate as any).toString().substring(0, 10) : null,
            technologyId: techId
        });
        this.updateLatestTechnologies();
        this.isModalOpen = true;
    }

    closeModal() {
        this.isModalOpen = false;
        this.planForm.reset();
    }
    savePlan() {
        if (this.planForm.invalid) {
            this.toastr.warning(this.translateService.instant('OFFRES.REQUIRED_FIELDS'), this.translateService.instant('COMMON.WARNING'));
            return;
        }

        const formValue = this.planForm.value;

        // One tech only as per new requirements
        const techId = formValue.technologyId ? Number(formValue.technologyId) : null;
        const selectedTech = this.technologies.find(t => t.id == techId);

        const planData: any = {
            name: formValue.name,
            description: formValue.description,
            price: formValue.price,
            duration: formValue.duration,
            active: formValue.active,
            nbuser: formValue.nbuser,
            commercialStartDate: formValue.commercialStartDate || null,
            commercialEndDate: formValue.commercialEndDate || null,
            type: formValue.type,
            technology: { id: techId } // Send only ID to the backend to avoid serialization issues
        };

        if (this.isEditMode && this.currentPlan) {
            this.subscriptionService.updatePlan(this.currentPlan.id!, planData).subscribe({
                next: () => {
                    Swal.fire({
                        icon: 'success',
                        title: this.translateService.instant('OFFRES.MODIFY_SUCCESS'),
                        customClass: { confirmButton: 'btn-standard-save' },
                        buttonsStyling: false
                    });
                    this.loadPlans();
                    this.closeModal();
                },
                error: (err) => {
                    this.toastr.error(err.error?.message || this.translateService.instant('COMMON.ERROR'), this.translateService.instant('COMMON.ERROR'));
                }
            });
        } else {
            this.subscriptionService.createPlan(planData).subscribe({
                next: () => {
                    Swal.fire({
                        icon: 'success',
                        title: this.translateService.instant('OFFRES.CREATE_SUCCESS'),
                        customClass: { confirmButton: 'btn-standard-save' },
                        buttonsStyling: false
                    });
                    this.loadPlans();
                    this.closeModal();
                },
                error: (err) => {
                    this.toastr.error(err.error?.message || this.translateService.instant('COMMON.ERROR'), this.translateService.instant('COMMON.ERROR'));
                }
            });
        }
    }

    archivePlan(id: number) {
        Swal.fire({
            title: this.translateService.instant('OFFRES.ARCHIVE_TITLE'),
            text: this.translateService.instant('OFFRES.ARCHIVE_TEXT'),
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: this.translateService.instant('OFFRES.DELETE_CONFIRM_BTN'),
            cancelButtonText: this.translateService.instant('OFFRES.DELETE_CANCEL'),
            customClass: {
                confirmButton: 'btn-standard-delete',
                cancelButton: 'btn-standard-cancel'
            },
            buttonsStyling: false
        }).then((result) => {
            if (result.isConfirmed) {
                this.subscriptionService.deletePlan(id).subscribe({
                    next: (res) => {
                        if (res && res.status === 'ARCHIVED_LINKED') {
                            this.toastr.info(this.translateService.instant('OFFRES.DELETE_LINKED'), this.translateService.instant('COMMON.INFO'));
                        } else {
                            this.toastr.success(this.translateService.instant('OFFRES.DELETE_SUCCESS'), this.translateService.instant('COMMON.SUCCESS'));
                        }
                        this.loadPlans();
                    },
                    error: (err) => {
                        const message = err.error?.message || err.error?.error || err.message || this.translateService.instant('COMMON.ERROR');
                        this.toastr.error(message, this.translateService.instant('COMMON.ERROR'));
                    }
                });
            }
        });
    }

    togglePlanStatus(plan: SubscriptionPlan) {
        if (!plan.id) return;

        const newStatus = !plan.active;
        this.subscriptionService.togglePlanStatus(plan.id, newStatus).subscribe({
            next: (updated) => {
                plan.active = updated.active;
                this.toastr.success(
                    this.translateService.instant('OFFRES.STATUS_SUCCESS'),
                    this.translateService.instant('COMMON.SUCCESS')
                );
                this.loadPlans();
            },
            error: (err) => {
                this.toastr.error(err.error?.message || this.translateService.instant('COMMON.ERROR'), this.translateService.instant('COMMON.ERROR'));
            }
        });
    }

    openDetailModal(offer: SubscriptionPlan) {
        this.selectedOffer = offer;
        this.isDetailModalOpen = true;
    }

    closeDetailModal() {
        this.isDetailModalOpen = false;
        this.selectedOffer = null;
    }

    getTechName(offer: SubscriptionPlan): string {
        return offer.technology ? offer.technology.nom : '';
    }

    trackByTech(item: Technology): number | string {
        return item?.id ?? item?.nom;
    }
}
