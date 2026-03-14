import { Component, OnInit, HostListener } from '@angular/core';
import { ClientService } from 'app/services/client.service';
import { Client } from 'app/models/app-models';
import { ToastrService } from 'ngx-toastr';
import { AuthenticationService } from 'app/auth/service/authentication.service';
import { CoreTranslationService } from '@core/services/translation.service';
import { locale as français } from 'app/main/pages/i18n/fr';
import { locale as english } from 'app/main/pages/i18n/en';
import { locale as arabic } from 'app/main/pages/i18n/ar';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-clients',
  templateUrl: './clients.component.html',
  styleUrls: ['./clients.component.scss']
})
export class ClientsComponent implements OnInit {
  public viewMode: 'list' | 'grid' = 'grid';
  public searchTerm: string = '';
  public isMobile: boolean = false;
  public loading: boolean = false;
  public clients: Client[] = [];
  public selectedClient: Client | null = null;
  public showClientDetailsModal: boolean = false;
  public isExporting: boolean = false;

  // Delete Modal
  public showDeleteModal: boolean = false;
  public clientIdToDelete: number | null = null;
  public isDeleting: boolean = false;

  // CRUD Form Modal
  public showFormModal: boolean = false;
  public currentClient: Client = this.bgEmptyClient();
  public isEditing: boolean = false;

  // Photo Upload
  public photoUploadType: 'url' | 'file' = 'url';
  public statusOptions = [
    { value: true, label: 'CLIENTS.ACTIVE' },
    { value: false, label: 'CLIENTS.INACTIVE' }
  ];

  // Pagination
  public currentPage: number = 1;
  public pageSize: number = 8;
  public totalPages: number = 1;

  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    this.checkScreenSize();
  }

  constructor(
    private clientService: ClientService,
    private toastr: ToastrService,
    private _authService: AuthenticationService,
    private _coreTranslationService: CoreTranslationService,
    private translateService: TranslateService
  ) {
    this._coreTranslationService.translate(français, english, arabic);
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
    this.loadClients();
  }

  private checkScreenSize() {
    this.isMobile = window.innerWidth < 992;
  }

  isClientActive(client: Client): boolean {
    const statut: any = client?.statut;

    if (statut === undefined || statut === null || statut === '') {
      return true;
    }

    if (typeof statut === 'boolean') {
      return statut;
    }

    const normalized = String(statut).trim().toUpperCase();
    return !['INACTIVE', 'DESACTIVE', 'DÉSACTIVÉ', 'DÉSACTIVEE', 'DESACTIVEE', 'DISABLED', 'FALSE', '0'].includes(normalized);
  }

  getClientStatusLabelKey(client: Client): string {
    return this.isClientActive(client) ? 'CLIENTS.ACTIVE' : 'CLIENTS.INACTIVE';
  }

  loadClients() {
    this.loading = true;
    this.clientService.getAllClients().subscribe({
      next: (data) => {
        this.clients = data;
        this.updateTotalPages();
        this.loading = false;
      },
      error: (error) => {
        this.toastr.error(this.translateService.instant('CLIENTS.LOAD_ERROR'), this.translateService.instant('COMMON.ERROR'));
        this.loading = false;
      }
    });
  }

  updateTotalPages() {
    this.totalPages = Math.ceil(this.clients.length / this.pageSize);
  }

  get filteredClients() {
    let filtered = this.clients;
    if (this.searchTerm) {
      filtered = this.clients.filter(client =>
        client.nom.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        client.email.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        client.secteur?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        client.tel?.includes(this.searchTerm) ||
        this.translateService.instant(this.getClientStatusLabelKey(client)).toLowerCase().includes(this.searchTerm.toLowerCase())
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

  confirmDelete(id: number) {
    this.clientIdToDelete = id;
    this.showDeleteModal = true;
  }

  cancelDelete() {
    this.showDeleteModal = false;
    this.clientIdToDelete = null;
  }

  deleteClient() {
    if (this.clientIdToDelete) {
      this.isDeleting = true;
      this.clientService.deleteClient(this.clientIdToDelete).subscribe({
        next: () => {
          this.toastr.success(this.translateService.instant('CLIENTS.DELETE_SUCCESS'), this.translateService.instant('COMMON.SUCCESS'));
          this.showDeleteModal = false;
          this.clientIdToDelete = null;
          this.isDeleting = false;
          this.loadClients();
        },
        error: () => {
          this.toastr.error(this.translateService.instant('COMMON.ERROR'), this.translateService.instant('COMMON.ERROR'));
          this.isDeleting = false;
        }
      });
    }
  }

  toggleClientStatus(client: Client) {
    const newStatut = !this.isClientActive(client);
    this.clientService.updateClient(client.id!, { ...client, statut: newStatut }).subscribe({
      next: () => {
        client.statut = newStatut;
        this.toastr.success(this.translateService.instant('CLIENTS.UPDATE_SUCCESS'), this.translateService.instant('COMMON.SUCCESS'));
      },
      error: () => {
        this.toastr.error(this.translateService.instant('COMMON.ERROR'), this.translateService.instant('COMMON.ERROR'));
      }
    });
  }

  // Details Modal
  openDetails(client: Client) {
    this.selectedClient = client;
    this.showClientDetailsModal = true;
  }

  closeDetails() {
    this.showClientDetailsModal = false;
    this.selectedClient = null;
  }

  // Create / Edit Logic
  initCreate() {
    this.currentClient = this.bgEmptyClient();
    this.isEditing = false;
    this.photoUploadType = 'url';
    this.showFormModal = true;
  }

  initEdit(client: Client) {
    this.currentClient = { ...client, statut: this.isClientActive(client) };
    this.isEditing = true;
    this.photoUploadType = 'url';
    this.showFormModal = true;
  }

  closeForm() {
    this.showFormModal = false;
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        this.currentClient.photo = reader.result as string;
      };
    }
  }

  saveClient() {
    if (this.currentClient.statut === undefined || this.currentClient.statut === null || this.currentClient.statut === '') {
      this.currentClient.statut = true;
    }

    if (!this.currentClient.nom || !this.currentClient.email) {
      this.toastr.warning(this.translateService.instant('CLIENTS.REQUIRED_FIELDS'), this.translateService.instant('COMMON.WARNING'));
      return;
    }

    if (this.isEditing && this.currentClient.id) {
      const payload: Client = {
        ...this.currentClient,
        statut: this.isClientActive(this.currentClient)
      };

      this.clientService.updateClient(this.currentClient.id, payload).subscribe({
        next: () => {
          this.toastr.success(this.translateService.instant('CLIENTS.UPDATE_SUCCESS'), this.translateService.instant('COMMON.SUCCESS'));
          this.closeForm();
          this.loadClients();
        },
        error: (err) => {
          const errMsg = err.error?.message || this.translateService.instant('COMMON.ERROR');
          this.toastr.error(errMsg, this.translateService.instant('COMMON.ERROR'));
        }
      });
    } else {
      const payload: Client = {
        ...this.currentClient,
        statut: this.isClientActive(this.currentClient)
      };

      this.clientService.createClient(payload).subscribe({
        next: () => {
          this.toastr.success(this.translateService.instant('CLIENTS.CREATE_SUCCESS'), this.translateService.instant('COMMON.SUCCESS'));
          this.closeForm();
          this.loadClients();
        },
        error: (err) => {
          const errMsg = err.error?.message || this.translateService.instant('COMMON.ERROR');
          this.toastr.error(errMsg, this.translateService.instant('COMMON.ERROR'));
        }
      });
    }
  }

  exportClients(format: 'pdf' | 'excel') {
    this.isExporting = true;

    this.clientService.exportClients(format).subscribe({
      next: (response) => {
        this.downloadFileFromResponse(response, `clients.${format === 'pdf' ? 'pdf' : 'xlsx'}`);
        this.toastr.success(this.translateService.instant('CLIENTS.EXPORT_SUCCESS'), this.translateService.instant('COMMON.SUCCESS'));
        this.isExporting = false;
      },
      error: (error) => {
        this.resolveBackendErrorMessage(error).then((backendMessage) => {
          const status = error?.status ? ` (HTTP ${error.status})` : '';
          const message = backendMessage
            ? `${this.translateService.instant('CLIENTS.EXPORT_ERROR')} : ${backendMessage}${status}`
            : `${this.translateService.instant('CLIENTS.EXPORT_ERROR')}${status}`;
          this.toastr.error(message, this.translateService.instant('COMMON.ERROR'));
        }).finally(() => {
          this.isExporting = false;
        });
      }
    });
  }

  private async resolveBackendErrorMessage(error: any): Promise<string | null> {
    const rawError = error?.error;

    if (rawError instanceof Blob) {
      try {
        const text = await rawError.text();
        if (!text) {
          return error?.message || null;
        }

        try {
          const parsed = JSON.parse(text);
          return parsed?.message || parsed?.error || text;
        } catch {
          return text;
        }
      } catch {
        return error?.message || null;
      }
    }

    if (typeof rawError === 'string') {
      return rawError;
    }

    return rawError?.message || rawError?.error || error?.message || null;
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

  private bgEmptyClient(): Client {
    return {
      nom: '',
      adresse: '',
      secteur: '',
      photo: '',
      email: '',
      tel: '',
      statut: true
    };
  }
}
