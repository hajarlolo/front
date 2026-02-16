import { Component, OnInit, HostListener, ViewChild } from '@angular/core';
import { SubscriptionService } from 'app/services/subscription.service';
import { TechnologyService } from 'app/services/technology.service';
import { SubscriptionPlan, Technology } from 'app/models/app-models';
import { ToastrService } from 'ngx-toastr';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthenticationService } from 'app/auth/service/authentication.service';
import Swal from 'sweetalert2';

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
    public currentPlan: SubscriptionPlan | null = null;

    public planForm: FormGroup;
    public activeFilter: 'GROUPED' | 'ALL' = 'GROUPED';

    // History Modal
    public isHistoryModalOpen: boolean = false;
    public selectedGroupVersions: SubscriptionPlan[] = [];
    public selectedGroupRootId: number | null = null;

    @HostListener('window:resize', ['$event'])
    onResize(event: any) {
        this.checkScreenSize();
    }

    constructor(
        private subscriptionService: SubscriptionService,
        private technologyService: TechnologyService,
        private toastr: ToastrService,
        private fb: FormBuilder,
        private _authService: AuthenticationService
    ) {
        this.planForm = this.fb.group({
            name: ['', Validators.required],
            description: ['', Validators.required],
            price: [0, [Validators.required, Validators.min(0)]],
            duration: [30, [Validators.required, Validators.min(1)]],
            features: [''],
            active: [true],
            version: [1],
            commercialStartDate: [null], // Optional
            commercialEndDate: [null],   // Optional
            technologyId: [[], Validators.required]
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
    }

    private checkScreenSize() {
        this.isMobile = window.innerWidth < 992;
    }

    loadTechnologies() {
        this.technologyService.getAll().subscribe({
            next: (data) => this.technologies = data,
            error: () => this.toastr.error('Erreur lors du chargement des technologies')
        });
    }

    /**
     * Filters technologies to show only one representative (Active or Latest) per technology group.
     * Used in the selection list when creating/editing a plan.
     */
    get latestTechnologies(): Technology[] {
        const groups = new Map<number, Technology[]>();

        this.technologies.forEach(tech => {
            const groupId = tech.rootId || tech.id!;
            if (!groups.has(groupId)) {
                groups.set(groupId, []);
            }
            groups.get(groupId)?.push(tech);
        });

        const representatives: Technology[] = [];

        groups.forEach((techs) => {
            // 1. Try to find the ACTIVE version
            const active = techs.find(t => t.disponible);
            if (active) {
                representatives.push(active);
            }
            // 2. If no active version, pick the LATEST version
            else {
                techs.sort((a, b) => {
                    const vA = parseInt((a.version || '0').toString().replace(/\D/g, ''), 10) || 0;
                    const vB = parseInt((b.version || '0').toString().replace(/\D/g, ''), 10) || 0;
                    return vB - vA;
                });
                if (techs.length > 0) {
                    representatives.push(techs[0]);
                }
            }
        });

        return representatives.sort((a, b) => a.nom.localeCompare(b.nom));
    }

    loadPlans() {
        this.loading = true;
        this.subscriptionService.getAllPlans().subscribe({
            next: (data) => {
                this.offers = data;
                this.loading = false;
            },
            error: (error) => {
                this.toastr.error('Erreur lors du chargement des plans');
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

    /**
     * Groups offers by rootId.
     * Returns the 'Active' plan for each group. 
     * If no active plan exists, returns the latest version.
     */
    get uniqueOfferGroups(): SubscriptionPlan[] {
        const groups = new Map<number, SubscriptionPlan[]>();

        this.offers.forEach(offer => {
            // Use root_id to group. If root_id is null (legacy), use id.
            // Based on user data: 23, 24, 25 all have root_id = 23.
            const groupId = offer.rootId || offer.id!;

            if (!groups.has(groupId)) {
                groups.set(groupId, []);
            }
            groups.get(groupId)?.push(offer);
        });

        const representatives: SubscriptionPlan[] = [];

        groups.forEach((plans) => {
            // 1. Try to find the ACTIVE plan (status = 1) that is NOT expired
            const active = plans.find(p => p.active && !this.isExpired(p));
            if (active) {
                representatives.push(active);
            }
            // 2. If no active/valid plan, find the LATEST version (max version number)
            else {
                plans.sort((a, b) => {
                    // Robust parsing of version string '1', '2', 'v1' etc.
                    const vA = parseInt((a.version || '0').toString().replace(/\D/g, ''), 10) || 0;
                    const vB = parseInt((b.version || '0').toString().replace(/\D/g, ''), 10) || 0;
                    return vB - vA; // Descending
                });
                if (plans.length > 0) {
                    representatives.push(plans[0]);
                }
            }
        });

        // Filter by search term
        return representatives.filter(offer =>
            (offer.name || '').toLowerCase().includes(this.searchTerm.toLowerCase()) ||
            (offer.description || '').toLowerCase().includes(this.searchTerm.toLowerCase())
        );
    }

    get filteredOffers() {
        // Dashboard: Show only ONE representative card per offer group (Active or Latest)
        // This matches the user's "Offre 1 - latest version only" requirement.
        return this.uniqueOfferGroups;
    }

    openAddModal() {
        this.isEditMode = false;
        this.currentPlan = null;
        this.planForm.reset({
            name: '',
            description: '',
            price: 0,
            duration: 30,
            features: '',
            active: true,
            version: 1,
            commercialStartDate: null,
            commercialEndDate: null,
            technologyId: []
        });
        this.isModalOpen = true;
    }

    openEditModal(plan: SubscriptionPlan) {
        this.isEditMode = true;
        this.currentPlan = plan;

        // Parse features from JSON string
        let featuresText = '';
        if (plan.features) {
            try {
                const featuresArray = typeof plan.features === 'string' ? JSON.parse(plan.features) : plan.features;
                featuresText = Array.isArray(featuresArray) ? featuresArray.join('\n') : '';
            } catch (e) {
                featuresText = Array.isArray(plan.features) ? plan.features.join('\n') : '';
            }
        }

        // Map technologies to their IDs
        const techIds = plan.technologies ? plan.technologies.map(t => t.id) : [];

        // For editing, we increment version automatically
        const versionStr = plan.version ? plan.version.toString() : '';
        let currentVerNum = 1;
        if (versionStr) {
            const matches = versionStr.match(/\d+/);
            if (matches) currentVerNum = parseInt(matches[0], 10);
        }
        const nextVersion = currentVerNum + 1;

        this.planForm.patchValue({
            name: plan.name,
            description: plan.description,
            price: plan.price,
            duration: plan.duration,
            features: featuresText,
            active: plan.active,
            version: nextVersion,
            commercialStartDate: plan.commercialStartDate ? (plan.commercialStartDate as any).toString().substring(0, 10) : null,
            commercialEndDate: plan.commercialEndDate ? (plan.commercialEndDate as any).toString().substring(0, 10) : null,
            technologyId: techIds
        });
        this.isModalOpen = true;
    }



    closeModal() {
        this.isModalOpen = false;
        this.planForm.reset();
    }

    // History & Versioning
    openHistoryModal(offer: SubscriptionPlan) {
        const targetRootId = offer.rootId || offer.id!;
        const targetName = offer.name.trim().toLowerCase();

        this.selectedGroupRootId = targetRootId;

        this.selectedGroupVersions = this.offers.filter(p => {
            // 1. Strict Root ID Check (Primary)
            const pRoot = p.rootId || p.id!;
            const rootMatch = (pRoot == targetRootId);

            // 2. Name Check (Safety fallback if rootId is missing/null in response)
            const nameMatch = (p.name.trim().toLowerCase() === targetName);

            const match = rootMatch || nameMatch;
            return match;
        }).sort((a, b) => {
            const vA = parseInt((a.version || '0').toString().replace(/\D/g, ''), 10) || 0;
            const vB = parseInt((b.version || '0').toString().replace(/\D/g, ''), 10) || 0;
            return vB - vA;
        });

        this.isHistoryModalOpen = true;
    }

    closeHistoryModal() {
        this.isHistoryModalOpen = false;
        this.selectedGroupVersions = [];
        this.selectedGroupRootId = null;
    }

    prepareNewVersion() {
        // Use the latest version from the selected group to pre-fill
        if (this.selectedGroupVersions.length > 0) {
            const latest = this.selectedGroupVersions[0]; // Already sorted desc
            this.openEditModal(latest);
            this.closeHistoryModal(); // Close history to focus on editing workflow
        }
    }

    savePlan() {
        if (this.planForm.invalid) {
            this.toastr.warning('Veuillez remplir tous les champs requis');
            return;
        }

        const formValue = this.planForm.value;

        // Transform features array to JSON string for backend
        const featuresArray = formValue.features ? formValue.features.split('\n').filter((f: string) => f.trim()) : [];

        // Find selected technologies based on IDs array
        // Input might be single ID or array depending on select component, ensure array
        const selectedIds = Array.isArray(formValue.technologyId)
            ? formValue.technologyId
            : [formValue.technologyId];

        const selectedTechs = this.technologies.filter(t => selectedIds.includes(t.id));

        const planData: any = {
            name: formValue.name,
            description: formValue.description,
            price: formValue.price,
            duration: formValue.duration,
            features: JSON.stringify(featuresArray), // Backend expects JSON string
            active: formValue.active,
            version: formValue.version,
            commercialStartDate: formValue.commercialStartDate || null,
            commercialEndDate: formValue.commercialEndDate || null,
            technologies: selectedTechs // Send list of technology objects
        };

        if (this.isEditMode && this.currentPlan) {
            this.subscriptionService.updatePlan(this.currentPlan.id!, planData).subscribe({
                next: () => {
                    Swal.fire({
                        icon: 'success',
                        title: 'Plan modifié avec succès',
                        customClass: { confirmButton: 'btn btn-success' }
                    });
                    this.loadPlans();
                    this.closeModal();
                },
                error: (err) => {
                    console.error('Error updating plan:', err);
                    this.toastr.error('Erreur lors de la modification');
                }
            });
        } else {
            this.subscriptionService.createPlan(planData).subscribe({
                next: () => {
                    Swal.fire({
                        icon: 'success',
                        title: 'Plan créé avec succès',
                        customClass: { confirmButton: 'btn btn-success' }
                    });
                    this.loadPlans();
                    this.closeModal();
                },
                error: (err) => {
                    console.error('Error creating plan:', err);
                    this.toastr.error('Erreur lors de la création');
                }
            });
        }
    }

    deletePlan(id: number) {
        Swal.fire({
            title: 'Êtes-vous sûr?',
            text: 'Cette action est irréversible!',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Oui, supprimer',
            cancelButtonText: 'Annuler',
            customClass: {
                confirmButton: 'btn btn-danger',
                cancelButton: 'btn btn-secondary'
            }
        }).then((result) => {
            if (result.isConfirmed) {
                this.subscriptionService.deletePlan(id).subscribe({
                    next: () => {
                        this.toastr.success('Plan supprimé');
                        this.loadPlans();
                        // If we are in the history modal, verify if we need to close it or refresh it
                        if (this.isHistoryModalOpen) {
                            // Find the offer again to refresh the list efficiently or just close
                            // For simplicity, let's close for now or reload modal data if complex re-fetching needed
                            // But since loadPlans reloads all, we can re-filter if we kept the rootId
                            if (this.selectedGroupRootId) {
                                // Refresh current modal list from new 'this.offers'
                                // We need to wait for loadPlans to finish ideally, but loadPlans is async.
                                // For better UX, we could just remove from array locally:
                                this.selectedGroupVersions = this.selectedGroupVersions.filter(v => v.id !== id);
                                if (this.selectedGroupVersions.length === 0) {
                                    this.closeHistoryModal();
                                }
                            }
                        }
                    },
                    error: (err) => {
                        const message = err.error?.error || err.message || 'Erreur lors de la suppression';
                        // Check if message implies relation constraint
                        if (message.toLowerCase().includes('abonnements') || message.toLowerCase().includes('associée')) {
                            Swal.fire({
                                icon: 'error',
                                title: 'Impossible de supprimer',
                                text: 'Cette version est liée à des abonnements existants. Vous ne pouvez pas la supprimer pour le moment.',
                                customClass: { confirmButton: 'btn btn-primary' }
                            });
                        } else {
                            this.toastr.error(message);
                        }
                    }
                });
            }
        });
    }

    openLearnMoreModal(plan: SubscriptionPlan) {
        // Removed modal functionality as per the updated requirement
    }

    getFeatures(features: string | string[] | null | undefined): string[] {
        if (!features) {
            return [];
        }
        if (typeof features === 'string') {
            try {
                const parsed = JSON.parse(features);
                return Array.isArray(parsed) ? parsed : [];
            } catch {
                return [];
            }
        }
        return Array.isArray(features) ? features : [];
    }

    // Checkbox helpers for Technologies
    isTechSelected(techId: number): boolean {
        const selectedIds = this.planForm.get('technologyId')?.value || [];
        return Array.isArray(selectedIds) ? selectedIds.includes(techId) : selectedIds === techId;
    }

    onTechToggle(techId: number): void {
        const techControl = this.planForm.get('technologyId');
        let currentIds = techControl?.value;

        // Ensure it's an array
        if (!Array.isArray(currentIds)) {
            currentIds = currentIds ? [currentIds] : [];
        }

        if (currentIds.includes(techId)) {
            currentIds = currentIds.filter((id: number) => id !== techId);
        } else {
            currentIds.push(techId);
        }

        techControl?.setValue(currentIds);
        techControl?.markAsDirty();
    }
}
