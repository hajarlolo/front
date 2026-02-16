import { Component, OnInit, HostListener } from '@angular/core';
import { ClientService } from 'app/services/client.service';
import { Client } from 'app/models/app-models';
import { ToastrService } from 'ngx-toastr';
import { AuthenticationService } from 'app/auth/service/authentication.service';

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

  // CRUD Form Modal
  public showFormModal: boolean = false;
  public currentClient: Client = this.bgEmptyClient();
  public isEditing: boolean = false;
  public formMessage: { type: 'success' | 'danger', text: string } | null = null;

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
    private _authService: AuthenticationService
  ) { }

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

  loadClients() {
    this.loading = true;
    this.clientService.getAllClients().subscribe({
      next: (data) => {
        this.clients = data;
        this.updateTotalPages();
        this.loading = false;
      },
      error: (error) => {
        this.toastr.error('Erreur lors du chargement des clients', 'Erreur');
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
        client.tel?.includes(this.searchTerm)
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

  deleteClient(id: number) {
    if (confirm('Voulez-vous vraiment supprimer ce client ?')) {
      this.clientService.deleteClient(id).subscribe({
        next: () => {
          this.toastr.success('Client supprimé', 'Succès');
          this.loadClients();
        },
        error: () => this.toastr.error('Erreur lors de la suppression', 'Erreur')
      });
    }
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
    this.formMessage = null;
    this.currentClient = this.bgEmptyClient();
    this.isEditing = false;
    this.showFormModal = true;
  }

  initEdit(client: Client) {
    this.formMessage = null;
    this.currentClient = { ...client }; // Deep copy manually or shallow copy
    this.isEditing = true;
    this.showFormModal = true;
  }

  closeForm() {
    this.showFormModal = false;
    this.formMessage = null;
  }

  saveClient() {
    this.formMessage = null;
    // Validate form if needed
    if (!this.currentClient.nom || !this.currentClient.email) {
      this.formMessage = { type: 'danger', text: 'Nom et Email sont obligatoires.' };
      this.toastr.warning('Veuillez remplir les champs obligatoires', 'Attention');
      return;
    }

    if (this.isEditing && this.currentClient.id) {
      this.clientService.updateClient(this.currentClient.id, this.currentClient).subscribe({
        next: () => {
          this.toastr.success('Client mis à jour avec succès', 'Succès');
          this.formMessage = { type: 'success', text: 'Mis à jour effectuée avec succès !' };
          setTimeout(() => {
            this.closeForm();
            this.loadClients();
          }, 1500);
        },
        error: (err) => {
          const errMsg = err.error?.message || 'Erreur lors de la modification';
          this.formMessage = { type: 'danger', text: errMsg };
          this.toastr.error(errMsg, 'Erreur');
        }
      });
    } else {
      this.clientService.createClient(this.currentClient).subscribe({
        next: () => {
          this.toastr.success('Client créé avec succès', 'Succès');
          this.formMessage = { type: 'success', text: 'Client créé avec succès !' };
          setTimeout(() => {
            this.closeForm();
            this.loadClients();
          }, 1500);
        },
        error: (err) => {
          const errMsg = err.error?.message || 'Erreur lors de la création';
          this.formMessage = { type: 'danger', text: errMsg };
          this.toastr.error(errMsg, 'Erreur');
        }
      });
    }
  }

  private bgEmptyClient(): Client {
    return {
      nom: '',
      adresse: '',
      secteur: '',
      photo: '',
      email: '',
      tel: ''
    };
  }
}
