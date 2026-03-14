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
    public isExporting: boolean = false;

    // Filters
    public selectedEntity: string = 'all';
    public selectedAction: string = 'all';
    public searchTerm: string = '';
    public dateFrom: string = '';
    public dateTo: string = '';

    // Pagination
    public currentPage: number = 1;
    public pageSize: number = 10;
    public totalPages: number = 1;

    public actions = [
        { id: 'all', label: 'AUDIT.ALL_ACTIONS' },
        { id: 'INSERT', label: 'AUDIT.CREATION' },
        { id: 'UPDATE', label: 'AUDIT.MODIFICATION' },
        { id: 'DELETE', label: 'AUDIT.DELETION' }
    ];

    public entitiesList = [
        { id: 'all', label: 'AUDIT.ALL' },
        { id: 'techno', label: 'MENU.TECHNOLOGIES' },
        { id: 'offre', label: 'MENU.OFFRES' },
        { id: 'client', label: 'MENU.CLIENTS' },
        { id: 'abonnement', label: 'MENU.ABONNEMENTS' }
    ];

    // Modal
    public isDetailsModalOpen: boolean = false;
    public selectedLog: any = null;
    public auditDetails: any = null;
    public auditPayload: any = null;
    public auditDiffMap: any = null;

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
            const entityMatch = this.selectedEntity === 'all' || this.isSameEntityType(log.entityType, this.selectedEntity);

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

        this.totalPages = Math.ceil(this.filteredLogs.length / this.pageSize);
        if (this.currentPage > this.totalPages) {
            this.currentPage = this.totalPages || 1;
        }
    }

    get paginatedLogs(): AuditLog[] {
        const startIndex = (this.currentPage - 1) * this.pageSize;
        const endIndex = startIndex + this.pageSize;
        return this.filteredLogs.slice(startIndex, endIndex);
    }

    setPage(page: number) {
        if (page >= 1 && page <= this.totalPages) {
            this.currentPage = page;
        }
    }

    get pagesArray() {
        return Array(this.totalPages).fill(0).map((x, i) => i + 1);
    }

    parseData(dataStr: any): any {
        if (dataStr === null || dataStr === undefined) {
            return null;
        }
        let current = dataStr;

        // Some backends send JSON encoded multiple times (string inside string).
        for (let i = 0; i < 3; i++) {
            if (typeof current !== 'string') {
                return current;
            }

            const trimmed = current.trim();
            if (!trimmed) {
                return null;
            }

            try {
                current = JSON.parse(trimmed);
            } catch (e) {
                return current;
            }
        }

        return current;
    }

    getObjectKeys(obj: any): string[] {
        const normalizedObj = this.toPlainObject(obj);
        if (!normalizedObj) return [];
        const technicalFields = ['hibernateLazyInitializer', 'handler', 'createdAt', 'updatedAt', 'password', 'id', '_id'];
        const technicalFieldsNormalized = technicalFields.map(field => field.toLowerCase());
        return Object.keys(normalizedObj).filter(k => !technicalFieldsNormalized.includes((k || '').toLowerCase()));
    }

    isUpdateField(val: any): boolean {
        return val && typeof val === 'object' && val.hasOwnProperty('old') && val.hasOwnProperty('new');
    }

    openDetails(log: any) {
        this.selectedLog = log;
        this.auditDetails = this.parseData(log.data);
        this.auditDiffMap = this.resolveAuditDiffMap(this.auditDetails);
        this.auditPayload = this.resolveAuditPayload(this.auditDetails);
        this.isDetailsModalOpen = true;
    }

    closeDetails() {
        this.isDetailsModalOpen = false;
        this.selectedLog = null;
        this.auditDetails = null;
        this.auditDiffMap = null;
        this.auditPayload = null;
    }

    private resolveAuditDiffMap(details: any): any {
        const parsedDetails = this.toPlainObject(details);
        if (!parsedDetails) {
            return null;
        }

        const oldObj = this.pickObjectByAliases(parsedDetails, ['old', 'before', 'previous', 'oldValue', 'oldData']);
        const newObj = this.pickObjectByAliases(parsedDetails, ['new', 'after', 'current', 'newValue', 'newData']);

        // Case 1: Root payload uses aliases like { old/before/...: {...}, new/after/...: {...} }
        if (oldObj || newObj) {
            const keys = Array.from(new Set([...this.getObjectKeys(oldObj), ...this.getObjectKeys(newObj)]));

            const diffMap: any = {};
            keys.forEach(key => {
                diffMap[key] = {
                    old: oldObj?.[key],
                    new: newObj?.[key]
                };
            });

            return diffMap;
        }

        // Case 2: Field payload already uses { field: { old, new } }
        const diffMap: any = {};
        this.getObjectKeys(parsedDetails).forEach(key => {
            const value = parsedDetails[key];
            const pair = this.extractOldNewPair(value);
            if (pair) {
                diffMap[key] = {
                    old: pair.old,
                    new: pair.new
                };
            }
        });

        return Object.keys(diffMap).length ? diffMap : null;
    }

    private resolveAuditPayload(details: any): any {
        if (!details) {
            return null;
        }
        const parsedDetails = this.parseData(details);
        if (!parsedDetails) {
            return null;
        }

        const rootObject = this.toPlainObject(parsedDetails);
        if (!rootObject) {
            if (Array.isArray(parsedDetails)) {
                return { items: parsedDetails };
            }
            return { value: parsedDetails };
        }

        const newObj = this.pickObjectByAliases(rootObject, ['new', 'after', 'current', 'newValue', 'newData']);
        const oldObj = this.pickObjectByAliases(rootObject, ['old', 'before', 'previous', 'oldValue', 'oldData']);

        // For INSERT/DELETE we may get wrapped payload or direct entity payload.
        return newObj || oldObj || rootObject;
    }

    private toPlainObject(value: any): any {
        const parsedValue = this.parseData(value);
        if (parsedValue && typeof parsedValue === 'object' && !Array.isArray(parsedValue)) {
            return parsedValue;
        }
        return null;
    }

    private pickObjectByAliases(container: any, aliases: string[]): any {
        const objectContainer = this.toPlainObject(container);
        if (!objectContainer) {
            return null;
        }

        for (const alias of aliases) {
            const candidate = this.toPlainObject(objectContainer?.[alias]);
            if (candidate) {
                return candidate;
            }
        }

        return null;
    }

    private extractOldNewPair(value: any): { old: any; new: any } | null {
        const objectValue = this.toPlainObject(value);
        if (!objectValue) {
            return null;
        }

        const oldAliases = ['old', 'before', 'previous', 'oldValue', 'oldData'];
        const newAliases = ['new', 'after', 'current', 'newValue', 'newData'];

        const oldKey = oldAliases.find(alias => Object.prototype.hasOwnProperty.call(objectValue, alias));
        const newKey = newAliases.find(alias => Object.prototype.hasOwnProperty.call(objectValue, alias));

        if (!oldKey && !newKey) {
            return null;
        }

        return {
            old: oldKey ? objectValue[oldKey] : null,
            new: newKey ? objectValue[newKey] : null
        };
    }

    isImageKey(key: string): boolean {
        return key.toLowerCase().includes('photo') || key.toLowerCase().includes('image');
    }

    formatValue(val: any): string {
        if (val === null || val === undefined) return '—';

        if (typeof val === 'string' && this.isBackendSerializationError(val)) {
            return this.translateService.instant('COMMON.NA');
        }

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

    private isBackendSerializationError(value: string): boolean {
        const normalized = (value || '').toLowerCase();
        return normalized.includes('no serializer found for class')
            || normalized.includes('hibernateproxy')
            || normalized.includes('bytebuddyinterceptor')
            || normalized.includes('fail_on_empty_beans');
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
        const normalizedType = this.normalizeEntityType(type);

        switch (normalizedType) {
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

    exportLogs(format: 'pdf' | 'excel'): void {
        const exportEntity = this.getExportEntity();

        this.isExporting = true;

        this._auditService.exportLogs(format, {
            entity: exportEntity,
            action: this.selectedAction !== 'all' ? this.selectedAction : undefined,
            search: this.searchTerm?.trim() || undefined,
            fromDate: this.dateFrom || undefined,
            toDate: this.dateTo || undefined
        }).subscribe({
            next: (response) => {
                this.downloadFileFromResponse(response, `audit_logs.${format === 'pdf' ? 'pdf' : 'xlsx'}`);
                this._toastr.success(this.translateService.instant('AUDIT.EXPORT_SUCCESS'), this.translateService.instant('COMMON.SUCCESS'));
                this.isExporting = false;
            },
            error: (error) => {
                const backendMessage = error?.error?.message || error?.message;
                const status = error?.status ? ` (HTTP ${error.status})` : '';
                const message = backendMessage
                    ? `${this.translateService.instant('AUDIT.EXPORT_ERROR')} : ${backendMessage}${status}`
                    : `${this.translateService.instant('AUDIT.EXPORT_ERROR')}${status}`;
                this._toastr.error(message, this.translateService.instant('COMMON.ERROR'));
                this.isExporting = false;
            }
        });
    }

    private downloadFileFromResponse(response: any, fallbackFileName: string): void {
        const blob = response?.body as Blob;
        if (!blob) {
            return;
        }

        const contentDisposition = response.headers?.get('content-disposition') || response.headers?.get('Content-Disposition');
        const extractedFileName = this.extractFileName(contentDisposition);
        const fileName = extractedFileName || fallbackFileName;

        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        window.URL.revokeObjectURL(url);
    }

    private extractFileName(contentDisposition: string | null): string | null {
        if (!contentDisposition) {
            return null;
        }

        const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition);
        if (utf8Match?.[1]) {
            return decodeURIComponent(utf8Match[1]);
        }

        const simpleMatch = /filename="?([^";]+)"?/i.exec(contentDisposition);
        return simpleMatch?.[1] || null;
    }

    private isSameEntityType(sourceType: string, targetType: string): boolean {
        return this.normalizeEntityType(sourceType) === this.normalizeEntityType(targetType);
    }

    private normalizeEntityType(type: string): string {
        const value = (type || '').toString().trim().toLowerCase();

        if (['all', '*'].includes(value)) return 'all';
        if (['client', 'clients'].includes(value)) return 'client';
        if (['offre', 'offres', 'offer', 'offers'].includes(value)) return 'offre';
        if (['techno', 'technology', 'technologie', 'technologies', 'service', 'services'].includes(value)) return 'techno';
        if (['abonnement', 'abonnements', 'subscription', 'subscriptions'].includes(value)) return 'abonnement';

        return value;
    }

    private getExportEntity(): string | undefined {
        const normalized = this.normalizeEntityType(this.selectedEntity);

        switch (normalized) {
            case 'client':
                return 'client';
            case 'offre':
                return 'offre';
            case 'techno':
                return 'techno';
            case 'abonnement':
                return 'abonnement';
            default:
                return undefined;
        }
    }

    get canExportByEntity(): boolean {
        return true;
    }
}
