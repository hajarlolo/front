import { Component, OnInit, HostListener } from '@angular/core';
import { TechnologyService } from 'app/services/technology.service';
import { Subscription, SubscriptionPlan, Technology } from 'app/models/app-models';
import { ToastrService } from 'ngx-toastr';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthenticationService } from 'app/auth/service/authentication.service';
import Swal from 'sweetalert2';
import { CoreTranslationService } from '@core/services/translation.service';
import { locale as français } from 'app/menu/i18n/fr';
import { locale as english } from 'app/menu/i18n/en';
import { locale as arabic } from 'app/menu/i18n/ar';
import { TranslateService } from '@ngx-translate/core';
import { SubscriptionService } from 'app/services/subscription.service';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-technologies',
  templateUrl: './technologies.component.html',
  styleUrls: ['./technologies.component.scss']
})
export class TechnologiesComponent implements OnInit {
  public viewMode: 'list' | 'grid' = 'grid';
  public searchTerm: string = '';
  public isMobile: boolean = false;
  public loading: boolean = false;
  public technologies: Technology[] = [];
  public isModalOpen: boolean = false;
  public isEditMode: boolean = false;
  public currentTech: Technology | null = null;
  public techForm: FormGroup;
  public activeFilter: 'ACTIVE' | 'ARCHIVED' = 'ACTIVE';

  // Detail Modal
  public isDetailModalOpen: boolean = false;
  public selectedTechnology: Technology | null = null;

  // Photo Upload
  public photoUploadType: 'url' | 'file' = 'url';

  // Pagination
  public currentPage: number = 1;
  public pageSize: number = 6;
  public totalPages: number = 1;

  public statusOptions = [
    { value: true, label: 'SERVICES.AVAILABLE_TEXT' },
    { value: false, label: 'SERVICES.NOT_AVAILABLE' }
  ];

  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    this.checkScreenSize();
  }

  constructor(
    private technologyService: TechnologyService,
    private subscriptionService: SubscriptionService,
    private toastr: ToastrService,
    private fb: FormBuilder,
    private _authService: AuthenticationService,
    private _coreTranslationService: CoreTranslationService,
    private translateService: TranslateService
  ) {
    this._coreTranslationService.translate(français, english, arabic);
    this.techForm = this.fb.group({
      nom: ['', Validators.required],
      categorie: ['', Validators.required],
      description: [''],
      photo: [''],
      apiUrl: [''],
      disponible: [true]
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
    this.loadTechnologies();
  }

  private checkScreenSize() {
    this.isMobile = window.innerWidth < 992;
  }

  loadTechnologies() {
    this.loading = true;
    this.technologyService.getAll().subscribe({
      next: (data) => {
        this.technologies = data;
        this.updateTotalPages();
        this.loading = false;
      },
      error: (error) => {
        this.toastr.error(this.translateService.instant('SERVICES.LOAD_ERROR'), this.translateService.instant('COMMON.ERROR'));
        this.loading = false;
      }
    });
  }

  get uniqueTechGroups(): Technology[] {
    let filtered = this.technologies;

    // Status Filter
    if (this.activeFilter === 'ACTIVE') {
      filtered = filtered.filter(tech => tech.disponible);
    } else {
      filtered = filtered.filter(tech => !tech.disponible);
    }

    // Search Filter
    const search = this.searchTerm.toLowerCase();
    if (search) {
      filtered = filtered.filter(tech =>
        tech.nom.toLowerCase().includes(search) ||
        (tech.categorie?.toLowerCase() || '').includes(search)
      );
    }

    return filtered;
  }

  get filteredTechnologies() {
    const filtered = this.uniqueTechGroups;
    this.totalPages = Math.ceil(filtered.length / this.pageSize);

    if (this.currentPage > this.totalPages) {
      this.currentPage = this.totalPages || 1;
    }

    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    return filtered.slice(startIndex, endIndex);
  }

  updateTotalPages() {
    this.totalPages = Math.ceil(this.uniqueTechGroups.length / this.pageSize);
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
    this.currentTech = null;
    this.photoUploadType = 'url';
    this.techForm.reset({
      nom: '',
      categorie: '',
      description: '',
      photo: '',
      apiUrl: '',
      disponible: true
    });
    this.isModalOpen = true;
  }

  openEditModal(tech: Technology) {
    this.isEditMode = true;
    this.currentTech = tech;
    this.photoUploadType = 'url';

    this.techForm.patchValue({
      nom: tech.nom,
      categorie: tech.categorie,
      description: tech.description,
      photo: tech.photo,
      apiUrl: tech.apiUrl || '',
      disponible: tech.disponible
    });
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
    this.techForm.reset();
  }

  // Detail Modal
  openDetailModal(tech: Technology) {
    this.selectedTechnology = tech;
    this.isDetailModalOpen = true;
  }

  closeDetailModal() {
    this.isDetailModalOpen = false;
    this.selectedTechnology = null;
  }

  saveTechnology() {
    if (this.techForm.invalid) {
      this.toastr.warning(this.translateService.instant('SERVICES.REQUIRED_FIELDS'), this.translateService.instant('COMMON.WARNING'));
      return;
    }

    const techData: Technology = this.techForm.value;

    if (this.isEditMode && this.currentTech) {
      this.technologyService.update(this.currentTech.id!, techData).subscribe({
        next: () => {
          Swal.fire({
            icon: 'success',
            title: this.translateService.instant('SERVICES.EDIT_SUCCESS'),
            customClass: { confirmButton: 'btn-standard-save' },
            buttonsStyling: false
          });
          this.loadTechnologies();
          this.closeModal();
        },
        error: () => this.toastr.error(this.translateService.instant('SERVICES.EDIT_ERROR'), this.translateService.instant('COMMON.ERROR'))
      });
    } else {
      this.technologyService.create(techData).subscribe({
        next: () => {
          Swal.fire({
            icon: 'success',
            title: this.translateService.instant('SERVICES.CREATE_SUCCESS'),
            customClass: { confirmButton: 'btn-standard-save' },
            buttonsStyling: false
          });
          this.loadTechnologies();
          this.closeModal();
        },
        error: () => this.toastr.error(this.translateService.instant('SERVICES.CREATE_ERROR'), this.translateService.instant('COMMON.ERROR'))
      });
    }
  }

  onFileSelected(event: any) {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      const reader = new FileReader();

      reader.onload = (e: any) => {
        const img = new Image();
        img.src = e.target.result;

        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          const MAX_WIDTH = 150;
          const MAX_HEIGHT = 150;
          canvas.width = MAX_WIDTH;
          canvas.height = MAX_HEIGHT;
          if (ctx) {
            ctx.drawImage(img, 0, 0, MAX_WIDTH, MAX_HEIGHT);
            const compressedBase64 = canvas.toDataURL('image/jpeg', 0.8);
            this.techForm.patchValue({ photo: compressedBase64 });
          }
        };
      };
      reader.readAsDataURL(file);
    }
  }

  toggleTechnologyStatus(tech: Technology) {
    const newStatus = !tech.disponible;
    this.technologyService.toggleStatus(tech.id!, newStatus).subscribe({
      next: () => {
        tech.disponible = newStatus;
        this.toastr.success(this.translateService.instant('SERVICES.STATUS_SUCCESS'), this.translateService.instant('COMMON.SUCCESS'));
        this.loadTechnologies();
      },
      error: (err) => {
        this.toastr.error(err.error?.message || this.translateService.instant('COMMON.ERROR'));
      }
    });
  }

  archiveTechnology(tech: Technology) {
    this.computeDeleteImpact().subscribe({
      next: (impact) => {
        const analysis = this.analyzeTechnologyLinks(tech, impact);

        Swal.fire({
          title: this.translateService.instant('SERVICES.DELETE_TITLE'),
          text: this.getDeleteConfirmationMessage(analysis),
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: this.translateService.instant('SERVICES.DELETE_CONFIRM_BTN'),
          cancelButtonText: this.translateService.instant('SERVICES.DELETE_CANCEL'),
          customClass: {
            confirmButton: 'btn-standard-delete',
            cancelButton: 'btn-standard-cancel'
          },
          buttonsStyling: false
        }).then((result) => {
          if (result.isConfirmed) {
            this.executeDeleteStrategy(tech, analysis);
          }
        });
      },
      error: () => {
        Swal.fire({
          title: this.translateService.instant('SERVICES.DELETE_TITLE'),
          text: this.translateService.instant('SERVICES.DELETE_TEXT'),
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: this.translateService.instant('SERVICES.DELETE_CONFIRM_BTN'),
          cancelButtonText: this.translateService.instant('SERVICES.DELETE_CANCEL'),
          customClass: {
            confirmButton: 'btn-standard-delete',
            cancelButton: 'btn-standard-cancel'
          },
          buttonsStyling: false
        }).then((result) => {
          if (result.isConfirmed) {
            this.technologyService.delete(tech.id!).subscribe({
              next: () => {
                this.toastr.success(this.translateService.instant('TECHNOLOGIES.DELETE_SUCCESS'), this.translateService.instant('COMMON.SUCCESS'));
                this.loadTechnologies();
              },
              error: (err) => {
                const message = err.error?.message || err.error?.error || err.message || this.translateService.instant('COMMON.ERROR');
                this.toastr.error(message, this.translateService.instant('COMMON.ERROR'));
              }
            });
          }
        });
      }
    });
  }

  private computeDeleteImpact() {
    return forkJoin({
      offers: this.subscriptionService.getAllPlans(),
      subscriptions: this.subscriptionService.getAllSubscriptions()
    });
  }

  private analyzeTechnologyLinks(tech: Technology, impact: { offers: SubscriptionPlan[]; subscriptions: Subscription[] }) {
    const offers = impact.offers || [];
    const subscriptions = impact.subscriptions || [];

    const relatedOffers = offers
      .filter(offer => Number(offer?.technology?.id) === Number(tech?.id))
      .filter(offer => !!offer?.id);

    const relatedOfferIds = relatedOffers.map(offer => Number(offer.id));

    const hasRelatedSubscriptions = subscriptions.some(sub =>
      (sub?.plans || []).some(plan => plan?.id && relatedOfferIds.includes(Number(plan.id)))
    );

    return {
      relatedOffers,
      hasRelatedOffers: relatedOffers.length > 0,
      hasRelatedSubscriptions
    };
  }

  private getDeleteConfirmationMessage(analysis: {
    hasRelatedOffers: boolean;
    hasRelatedSubscriptions: boolean;
  }): string {
    if (!analysis.hasRelatedOffers) {
      return this.translateService.instant('SERVICES.DELETE_TEXT_NO_OFFERS');
    }

    if (analysis.hasRelatedSubscriptions) {
      return this.translateService.instant('SERVICES.DELETE_TEXT_WITH_SUBSCRIPTIONS');
    }

    return this.translateService.instant('SERVICES.DELETE_TEXT_WITH_OFFERS');
  }

  private executeDeleteStrategy(tech: Technology, analysis: {
    relatedOffers: SubscriptionPlan[];
    hasRelatedOffers: boolean;
    hasRelatedSubscriptions: boolean;
  }): void {
    if (!analysis.hasRelatedOffers) {
      this.deleteTechnologyOnly(tech);
      return;
    }

    if (analysis.hasRelatedSubscriptions) {
      this.archiveTechnologyAndOffers(tech, analysis.relatedOffers);
      return;
    }

    this.deleteOffersThenTechnology(tech, analysis.relatedOffers);
  }

  private deleteTechnologyOnly(tech: Technology): void {
    this.technologyService.delete(tech.id!).subscribe({
      next: () => {
        this.toastr.success(this.translateService.instant('SERVICES.DELETE_SUCCESS'), this.translateService.instant('COMMON.SUCCESS'));
        this.loadTechnologies();
      },
      error: (err) => {
        const message = err.error?.message || err.error?.error || err.message || this.translateService.instant('COMMON.ERROR');
        this.toastr.error(message, this.translateService.instant('COMMON.ERROR'));
      }
    });
  }

  private deleteOffersThenTechnology(tech: Technology, relatedOffers: SubscriptionPlan[]): void {
    const deleteOfferCalls = relatedOffers
      .filter(offer => !!offer?.id)
      .map(offer => this.subscriptionService.deletePlan(offer.id!));

    if (!deleteOfferCalls.length) {
      this.deleteTechnologyOnly(tech);
      return;
    }

    forkJoin(deleteOfferCalls).subscribe({
      next: () => this.deleteTechnologyOnly(tech),
      error: () => {
        // If backend prevents hard delete due to hidden constraints, switch to archive behavior.
        this.archiveTechnologyAndOffers(tech, relatedOffers);
      }
    });
  }

  private archiveTechnologyAndOffers(tech: Technology, relatedOffers: SubscriptionPlan[]): void {
    const archiveOfferCalls = relatedOffers
      .filter(offer => !!offer?.id && offer.active)
      .map(offer =>
        this.subscriptionService.togglePlanStatus(offer.id!, false).pipe(catchError(() => of(null)))
      );

    const archiveTechnologyCall = tech.disponible
      ? this.technologyService.toggleStatus(tech.id!, false).pipe(catchError(() => of(null)))
      : of(null);

    forkJoin([...archiveOfferCalls, archiveTechnologyCall]).subscribe({
      next: () => {
        this.toastr.info(this.translateService.instant('SERVICES.DELETE_LINKED'), this.translateService.instant('COMMON.INFO'));
        this.loadTechnologies();
      },
      error: (err) => {
        const message = err.error?.message || err.error?.error || err.message || this.translateService.instant('COMMON.ERROR');
        this.toastr.error(message, this.translateService.instant('COMMON.ERROR'));
      }
    });
  }
}
