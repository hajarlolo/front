import { Component, OnInit, HostListener } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TechnologyService } from 'app/services/technology.service';
import { SubscriptionService } from 'app/services/subscription.service';
import { AuthenticationService } from 'app/auth/service/authentication.service';
import { Technology, SubscriptionPlan, Subscription } from 'app/models/app-models';
import { forkJoin } from 'rxjs';
import { ClientService } from 'app/services/client.service';
import { CoreTranslationService } from '@core/services/translation.service';
import { locale as français } from 'app/main/pages/i18n/fr';
import { locale as english } from 'app/main/pages/i18n/en';
import { locale as arabic } from 'app/main/pages/i18n/ar';
import { TranslateService } from '@ngx-translate/core';

interface DashboardGroup {
  name: string;
  icon: string;
  app: DashboardApp;
}

interface DashboardApp {
  id: number;
  name: string;
  icon: string;
  disponible: boolean;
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
  public apps: DashboardGroup[] = [];
  public currentApp: DashboardGroup | null = null;
  public loading: boolean = false;
  public isMobile: boolean = false;
  public showOfferDetailsModal: boolean = false;
  public selectedOfferForDetails: SubscriptionPlan | null = null;
  public currentUser: any;
  public isAdmin: boolean = false;

  // Global Stats
  public totalClients: number = 0;
  public totalOffers: number = 0;
  public totalTechs: number = 0;
  public totalActiveSubs: number = 0;

  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    this.checkScreenSize();
  }

  constructor(
    private _route: ActivatedRoute,
    private _router: Router,
    private technologyService: TechnologyService,
    private subscriptionService: SubscriptionService,
    private clientService: ClientService,
    private authService: AuthenticationService,
    private _coreTranslationService: CoreTranslationService,
    public translate: TranslateService
  ) {
    this.translate = translate;
    this.currentUser = this.authService.currentUserValue;
    this.isAdmin = this.currentUser?.role === 'ADMIN' || (this.currentUser?.role && this.currentUser.role.name === 'ADMIN');
    this._coreTranslationService.translate(français, english, arabic);
  }

  get isClient(): boolean {
    if (!this.currentUser || !this.currentUser.role) return false;
    const role = typeof this.currentUser.role === 'string' ? this.currentUser.role : this.currentUser.role.name;
    return role === 'CLIENT';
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
      subscriptions: this.subscriptionService.getAllSubscriptions(),
      clients: this.clientService.getAllClients()
    }).subscribe({
      next: (data) => {
        this.processData(data.technologies, data.plans, data.subscriptions, data.clients);
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load dashboard data', err);
        this.loading = false;
      }
    });
  }

  processData(technologies: Technology[], plans: SubscriptionPlan[], subscriptions: Subscription[], clients: any[]) {
    // Calculate Global Stats
    this.totalClients = clients.length;
    this.totalOffers = plans.filter(p => p.active).length;
    this.totalActiveSubs = subscriptions.filter(s => s.status === 'ACTIVE').length;

    this.totalTechs = technologies.length;

    this.apps = technologies.map(tech => {
      const techId = tech.id;
      const techPlans = plans.filter(p => p.active && (p as any).technology?.id === techId);

      const techSubs = subscriptions.filter(s => {
        return s.plans?.some(subPlan => techPlans.some(tp => tp.id === subPlan.id));
      });

      const activeSubs = techSubs.filter(s => s.status === 'ACTIVE');

      const revenue = activeSubs.reduce((acc, sub) => {
        const subPlansForTech = sub.plans?.filter(sp => techPlans.some(tp => tp.id === sp.id)) || [];
        const subRevenue = subPlansForTech.reduce((sum, p) => sum + (p.price || 0), 0);
        return acc + subRevenue;
      }, 0);

      // Determine most popular plan
      let popularPlanId = -1;
      let maxCount = -1;
      const planCounts = new Map<number, number>();
      techSubs.forEach(s => {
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

      const offers = techPlans.map(p => ({
        ...p,
        popular: p.id === popularPlanId
      }));

      const dashboardApp: DashboardApp = {
        id: tech.id!,
        name: tech.nom,
        icon: this.getIconForTech(tech.categorie),
        disponible: tech.disponible !== false,
        stats: [
          { title: 'DASHBOARDS.TOTAL_OFFERS', value: techPlans.length.toString(), icon: 'grid', color: 'primary' },
          { title: 'DASHBOARDS.ACTIVE_SUBS', value: activeSubs.length.toString(), icon: 'user-check', color: 'success' },
          { title: 'DASHBOARDS.REVENUE', value: `${revenue.toFixed(2)} DH`, icon: 'credit-card', color: 'info' }
        ],
        offers: offers
      };

      return {
        name: tech.nom,
        icon: dashboardApp.icon,
        app: dashboardApp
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

  selectApp(app: DashboardGroup) {
    this.currentApp = app;
    this.selectedApp = app.name;
  }

  get currentVersionApp(): DashboardApp | null {
    if (!this.currentApp) return null;
    return this.currentApp.app;
  }

  get hasOffers(): boolean {
    return this.currentVersionApp && this.currentVersionApp.offers && this.currentVersionApp.offers.length > 0;
  }

  navigateToOffers() {
    this._router.navigate(['/apps/offres']);
  }

  openOfferDetails(offer: SubscriptionPlan) {
    this.selectedOfferForDetails = offer;
    this.showOfferDetailsModal = true;
  }

  onCloseOfferDetailsModal() {
    this.showOfferDetailsModal = false;
    this.selectedOfferForDetails = null;
  }
  switchLang(lang: string) {
    this.translate.use(lang);
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }
}
