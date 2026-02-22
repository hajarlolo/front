import { Component, OnInit, HostListener } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TechnologyService } from 'app/services/technology.service';
import { SubscriptionService } from 'app/services/subscription.service';
import { AuthenticationService } from 'app/auth/service/authentication.service';
import { Technology, SubscriptionPlan, Subscription } from 'app/models/app-models';
import { forkJoin } from 'rxjs';
import { CoreTranslationService } from '@core/services/translation.service';
import { locale as français } from 'app/main/pages/i18n/fr';
import { locale as english } from 'app/main/pages/i18n/en';
import { locale as arabic } from 'app/main/pages/i18n/ar';

interface DashboardApp {
  id: number;
  name: string;
  icon: string;
  stats: {
    title: string;
    value: string;
    icon: string;
    color: string;
  }[];
  offers: SubscriptionPlan[];
}

@Component({
  selector: 'app-dashboards',
  templateUrl: './dashboards.component.html',
  styleUrls: ['./dashboards.component.scss']
})
export class DashboardsComponent implements OnInit {
  public selectedApp: string = '';
  public apps: DashboardApp[] = [];
  public currentApp: DashboardApp | null = null;
  public loading: boolean = false;
  public isMobile: boolean = false;
  public showOfferDetailsModal: boolean = false;
  public selectedOfferForDetails: SubscriptionPlan | null = null;
  public currentUser: any;

  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    this.checkScreenSize();
  }

  constructor(
    private _route: ActivatedRoute,
    private _router: Router,
    private technologyService: TechnologyService,
    private subscriptionService: SubscriptionService,
    private authService: AuthenticationService,
    private _coreTranslationService: CoreTranslationService
  ) {
    this.currentUser = this.authService.currentUserValue;
    this._coreTranslationService.translate(français, english, arabic);
  }

  get isClient(): boolean {
    if (!this.currentUser || !this.currentUser.role) return false;
    return this.currentUser.role === 'CLIENT';
  }

  ngOnInit(): void {
    this.checkScreenSize();
    this.loadDashboardData();
  }

  private checkScreenSize() {
    this.isMobile = window.innerWidth < 992;
  }

  loadDashboardData() {
    this.loading = true;
    forkJoin({
      technologies: this.technologyService.getAll(),
      plans: this.subscriptionService.getAllPlans(),
      subscriptions: this.subscriptionService.getAllSubscriptions()
    }).subscribe({
      next: (data) => {
        this.processData(data.technologies, data.plans, data.subscriptions);
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load dashboard data', err);
        this.loading = false;
      }
    });
  }

  processData(technologies: Technology[], plans: SubscriptionPlan[], subscriptions: Subscription[]) {
    this.apps = technologies.map(tech => {
      // Filter plans for this tech (where tech is in plan.technologies)
      const techId = tech.id;
      // ONLY include active plans for the dashboard display
      const techPlans = plans.filter(p => p.active && p.technologies?.some(t => t.id === techId));

      // Filter active subscriptions that contain any of these plans
      const techSubs = subscriptions.filter(s => {
        // s.plans is array of plans
        return s.plans?.some(subPlan => techPlans.some(tp => tp.id === subPlan.id));
      });

      const activeSubs = techSubs.filter(s => s.status === 'ACTIVE');

      // Calculate revenue
      const revenue = activeSubs.reduce((acc, sub) => {
        // Sum price of all plans in subscription that belong to this tech
        // (A subscription could have plans from other techs too? Assuming we count full price if relevant or just the relevant plan's price)
        // Let's count price of the plans that belong to this tech
        const subPlansForTech = sub.plans?.filter(sp => techPlans.some(tp => tp.id === sp.id)) || [];
        const subRevenue = subPlansForTech.reduce((sum, p) => sum + (p.price || 0), 0);
        return acc + subRevenue;
      }, 0);

      // Determine most popular plan
      let popularPlanId = -1;
      let maxCount = -1;
      const planCounts = new Map<number, number>();

      techSubs.forEach(s => {
        // Count occurrences of plans relevant to this tech
        s.plans?.forEach(sp => {
          if (techPlans.some(tp => tp.id === sp.id)) {
            planCounts.set(sp.id!, (planCounts.get(sp.id!) || 0) + 1);
          }
        });
      });

      planCounts.forEach((count, id) => {
        if (count > maxCount) {
          maxCount = count;
          popularPlanId = id;
        }
      });

      // Map plans and mark popular
      const offers = techPlans.map(p => ({
        ...p,
        features: this.getFeatures(p.features),
        popular: p.id === popularPlanId
      }));

      return {
        id: tech.id!,
        name: tech.nom,
        icon: this.getIconForTech(tech.categorie),
        stats: [
          { title: 'DASHBOARDS.TOTAL_OFFERS', value: techPlans.length.toString(), icon: 'grid', color: 'primary' },
          { title: 'DASHBOARDS.ACTIVE_SUBS', value: activeSubs.length.toString(), icon: 'user-check', color: 'success' },
          { title: 'DASHBOARDS.REVENUE', value: `${revenue.toFixed(2)} DH`, icon: 'credit-card', color: 'info' }
        ],
        offers: offers
      };
    });

    if (this.apps.length > 0) {
      this.selectApp(this.apps[0]);
    }
  }

  getIconForTech(category: string): string {
    const lower = category?.toLowerCase() || '';
    if (lower.includes('mail')) return 'mail';
    if (lower.includes('content') || lower.includes('ged')) return 'file-text';
    if (lower.includes('archive')) return 'archive';
    return 'cpu';
  }

  selectApp(app: DashboardApp) {
    this.currentApp = app;
    this.selectedApp = app.name;
  }

  openOfferDetails(offer: SubscriptionPlan) {
    this.selectedOfferForDetails = offer;
    this.showOfferDetailsModal = true;
  }

  onCloseOfferDetailsModal() {
    this.showOfferDetailsModal = false;
    this.selectedOfferForDetails = null;
  }

  orderPlan(offer: SubscriptionPlan) {
    // Navigate to abonnements with query params to trigger modal open
    this._router.navigate(['/abonnements'], {
      queryParams: {
        action: 'add',
        planIds: offer.id
      }
    });
  }

  getFeatures(features: any): string[] {
    if (!features) return [];
    if (typeof features === 'string') {
      try {
        return JSON.parse(features);
      } catch {
        return [];
      }
    }
    return Array.isArray(features) ? features : [];
  }
}