import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuditService } from 'app/services/audit.service';
import { AuditLog } from 'app/models/app-models';
import { ToastrService } from 'ngx-toastr';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { TranslateService } from '@ngx-translate/core';
import { CoreTranslationService } from '@core/services/translation.service';
import { locale as français } from 'app/main/pages/i18n/fr';
import { locale as english } from 'app/main/pages/i18n/en';
import { locale as arabic } from 'app/main/pages/i18n/ar';

@Component({
    selector: 'app-historique',
    templateUrl: './historique.component.html',
    styleUrls: ['./historique.component.scss']
})
export class HistoriqueComponent implements OnInit, OnDestroy {
    public logs: AuditLog[] = [];
    public filteredLogs: AuditLog[] = [];
    public loading: boolean = false;

    // Filters
    public selectedEntity: string = 'all';
    public selectedAction: string = 'all';
    public searchTerm: string = '';
    public dateFrom: string = '';
    public dateTo: string = '';

    // Modal
    public isDetailsModalOpen: boolean = false;
    public selectedLog: any = null;
    public auditDetails: any = null;

    private _unsubscribeAll: Subject<any>;

    constructor(
        private _auditService: AuditService,
        private _route: ActivatedRoute,
        private _toastr: ToastrService,
        private translateService: TranslateService,
        private _coreTranslationService: CoreTranslationService
    ) {
        this._unsubscribeAll = new Subject();
        this._coreTranslationService.translate(français, english, arabic);
    }

    ngOnInit(): void {
        // Listen to route params for entity filtering
        this._route.params.pipe(takeUntil(this._unsubscribeAll)).subscribe(params => {
            if (params['entity']) {
                this.selectedEntity = params['entity'];
            } else {
                this.selectedEntity = 'all';
            }
            this.loadLogs();
        });
    }

    ngOnDestroy(): void {
        this._unsubscribeAll.next();
        this._unsubscribeAll.complete();
    }

    loadLogs() {
        this.loading = true;
        this._auditService.getAllLogs().subscribe({
            next: (data) => {
                this.logs = data.sort((a, b) => new Date(b.changeDate).getTime() - new Date(a.changeDate).getTime());
                this.applyFilters();
                this.loading = false;
            },
            error: () => {
                this._toastr.error(this.translateService.instant('AUDIT.LOAD_ERROR'));
                this.loading = false;
            }
        });
    }

    applyFilters() {
        this.filteredLogs = this.logs.filter(log => {
            // Entity Filter
            const entityMatch = this.selectedEntity === 'all' || log.entityType === this.selectedEntity;

            // Action Filter
            const actionMatch = this.selectedAction === 'all' || log.action === this.selectedAction;

            // Search Term (User, Label, Comment)
            const searchMatch = !this.searchTerm ||
                log.entityLabel.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                log.roleName?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                log.comment.toLowerCase().includes(this.searchTerm.toLowerCase());

            // Date Range
            let dateMatch = true;
            const logDate = new Date(log.changeDate);
            if (this.dateFrom) {
                dateMatch = dateMatch && logDate >= new Date(this.dateFrom);
            }
            if (this.dateTo) {
                // Add 23:59:59 to dateTo
                const to = new Date(this.dateTo);
                to.setHours(23, 59, 59, 999);
                dateMatch = dateMatch && logDate <= to;
            }

            return entityMatch && actionMatch && searchMatch && dateMatch;
        });
    }

    parseData(dataStr: string): any {
        try {
            return JSON.parse(dataStr);
        } catch (e) {
            return null;
        }
    }

    getObjectKeys(obj: any): string[] {
        if (!obj) return [];
        const technicalFields = ['hibernateLazyInitializer', 'handler', 'createdAt', 'updatedAt', 'password'];
        return Object.keys(obj).filter(k => !technicalFields.includes(k));
    }

    isUpdateField(val: any): boolean {
        return val && typeof val === 'object' && val.hasOwnProperty('old') && val.hasOwnProperty('new');
    }

    openDetails(log: any) {
        this.selectedLog = log;
        this.auditDetails = this.parseData(log.data);
        this.isDetailsModalOpen = true;
    }

    closeDetails() {
        this.isDetailsModalOpen = false;
        this.selectedLog = null;
        this.auditDetails = null;
    }

    isImageKey(key: string): boolean {
        return key.toLowerCase().includes('photo') || key.toLowerCase().includes('image');
    }

    formatValue(val: any): string {
        if (val === null || val === undefined) return '—';

        // Handle Date strings (detecting simple ISO patterns)
        if (typeof val === 'string' && val.match(/^\d{4}-\d{2}-\d{2}/)) {
            const d = new Date(val);
            if (!isNaN(d.getTime())) {
                const lang = this.translateService.currentLang || 'fr';
                return d.toLocaleDateString(lang === 'ar' ? 'ar-SA' : lang === 'en' ? 'en-US' : 'fr-FR');
            }
        }

        if (Array.isArray(val)) {
            if (val.length === 0) return this.translateService.instant('OFFRES.NONE');
            return val.map(item => this.formatValue(item)).join(', ');
        }

        if (typeof val === 'object') {
            // Smart extraction of labels from common entity structures
            if (val.nom) return val.nom;
            if (val.name) return val.name;
            if (val.label) return val.label;
            if (val.email) return val.email;

            // Handle SubscriptionOffer specifically (val.plan.name)
            if (val.plan && (val.plan.name || val.plan.nom)) return val.plan.name || val.plan.nom;

            // Handle Client object if passed directly
            if (val.prenom && val.nom) return `${val.prenom} ${val.nom}`;

            // Handle ID-only objects
            if (val.id && Object.keys(val).length === 1) return `#${val.id}`;

            const keys = Object.keys(val);
            if (keys.length > 0) {
                // Return the first string-like property that isn't ID or technical
                const identifyingKey = keys.find(k => ['title', 'displayName', 'username', 'code', 'libelle', 'description'].includes(k.toLowerCase()));
                if (identifyingKey) return val[identifyingKey];
            }

            // If it has an ID, show #ID
            if (val.id) return `#${val.id}`;

            return this.translateService.instant('COMMON.DETAILS') + '...';
        }

        if (typeof val === 'boolean') {
            return val ? this.translateService.instant('COMMON.YES') : this.translateService.instant('COMMON.NO');
        }

        return val.toString();
    }

    getEntityIcon(type: string): string {
        switch (type) {
            case 'techno': return 'monitor';
            case 'offre': return 'package';
            case 'client': return 'users';
            case 'abonnement': return 'calendar';
            default: return 'layers';
        }
    }

    getEntityLabel(type: string): string {
        switch (type) {
            case 'techno': return this.translateService.instant('MENU.TECHNOLOGIES');
            case 'offre': return this.translateService.instant('MENU.OFFRES');
            case 'client': return this.translateService.instant('MENU.CLIENTS');
            case 'abonnement': return this.translateService.instant('MENU.ABONNEMENTS');
            case 'all': return this.translateService.instant('AUDIT.ALL');
            default: return type;
        }
    }

    getActionLabel(action: string): string {
        switch (action) {
            case 'INSERT': return this.translateService.instant('AUDIT.INSERT');
            case 'UPDATE': return this.translateService.instant('AUDIT.UPDATE');
            case 'DELETE': return this.translateService.instant('AUDIT.DELETE');
            default: return action;
        }
    }
}
