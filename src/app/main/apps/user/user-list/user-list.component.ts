import { TranslateService } from '@ngx-translate/core';
import { Component, OnInit, ViewChild, ViewEncapsulation, HostListener } from '@angular/core';
import { UserListService } from 'app/main/apps/user/user-list/user-list.service';
import { UserProfile } from 'app/models/app-models';
import { locale as français } from 'app/main/apps/user/i18N/fr';
import { locale as arabic } from 'app/main/apps/user/i18N/ar';
import { locale as english } from 'app/main/apps/user/i18N/en';
import { CoreTranslationService } from '@core/services/translation.service';
import { DatatableComponent } from '@swimlane/ngx-datatable';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { FormGroup, Validators, FormControl } from '@angular/forms';
import { DomSanitizer } from '@angular/platform-browser';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-user-list',
  templateUrl: './user-list.component.html',
  styleUrls: ['./user-list.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class UserListComponent implements OnInit {
  // Public
  base64?: string;
  fileSelected?: Blob;
  imageUrl?: any;
  public viewMode: 'list' | 'grid' = 'list';
  public isMobile: boolean = false;

  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    this.checkScreenSize();
  }

  private checkScreenSize() {
    this.isMobile = window.innerWidth < 992;
  }

  public addform = new FormGroup({
    firstname: new FormControl('', [Validators.required]),
    lastname: new FormControl('', [Validators.required]),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(6)]),
    phone: new FormControl(''),
    roleId: new FormControl(null, [Validators.required])
  });

  roles: any[] = [];

  users: UserProfile[] = [];
  filteredUsers: UserProfile[] = [];
  paginatedUsers: UserProfile[] = [];

  // Pagination
  totalPages: number = 0;
  currentPage: number = 1;
  pageSize: number = 10;
  totalElements: number = 0;
  pagesArray: number[] = [];

  searchValue: string = '';

  constructor(
    private sant: DomSanitizer,
    private modalService: NgbModal,
    private _coreTranslationService: CoreTranslationService,
    private service: UserListService,
    private translateService: TranslateService
  ) {
    this._coreTranslationService.translate(arabic, français, english);
  }

  ngOnInit(): void {
    this.checkScreenSize();
    this.getUsers();
    this.getRoles();
  }

  getRoles() {
    this.service.getRoles().subscribe(data => {
      this.roles = data;
    });
  }

  getUsers() {
    this.service.getAllUsers().subscribe((data) => {
      this.users = data;
      this.filterUsers();
    });
  }

  filterUsers() {
    if (this.searchValue) {
      const lower = this.searchValue.toLowerCase();
      this.filteredUsers = this.users.filter(u =>
        u.firstName?.toLowerCase().includes(lower) ||
        u.lastName?.toLowerCase().includes(lower) ||
        u.email?.toLowerCase().includes(lower)
      );
    } else {
      this.filteredUsers = [...this.users];
    }
    this.totalElements = this.filteredUsers.length;
    this.totalPages = Math.ceil(this.totalElements / this.pageSize);
    this.pagesArray = Array(this.totalPages).fill(0).map((x, i) => i + 1);
    this.setPage(1);
  }

  setPage(page: number) {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    const start = (page - 1) * this.pageSize;
    const end = start + this.pageSize;
    this.paginatedUsers = this.filteredUsers.slice(start, end);
  }

  search() {
    this.filterUsers();
  }

  modalOpenForm(modalForm) {
    this.modalService.open(modalForm);
  }

  lock(id: number) {
    const userToUpdate = this.users.find(u => u.id === id);
    if (!userToUpdate) return;

    Swal.fire({
      title: 'Êtes-vous sûr?',
      text: "Voulez-vous modifier le statut de cet utilisateur?",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Oui, changer!',
      customClass: {
        confirmButton: 'btn btn-primary',
        cancelButton: 'btn btn-danger ml-1'
      }
    }).then((result) => {
      if (result.value) {
        this.service.lock(id, userToUpdate).subscribe(() => {
          userToUpdate.enabled = !userToUpdate.enabled;
          Swal.fire({
            icon: 'success',
            title: 'Succès!',
            text: 'Statut mis à jour.',
            customClass: {
              confirmButton: 'btn btn-success'
            }
          });
          this.filterUsers(); // update list view
        });
      }
    });
  }

  deleteUser(id: number) {
    Swal.fire({
      title: 'Supprimer?',
      text: "Cela supprimera définitivement l'utilisateur!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Oui, supprimer!',
      customClass: {
        confirmButton: 'btn btn-danger',
        cancelButton: 'btn btn-primary ml-1'
      }
    }).then((result) => {
      if (result.value) {
        this.service.delete(id).subscribe(() => {
          this.users = this.users.filter(u => u.id !== id);
          this.filterUsers();
          Swal.fire('Supprimé!', 'Utilisateur supprimé.', 'success');
        }, err => {
          Swal.fire('Erreur', 'Impossible de supprimer.', 'error');
        });
      }
    });
  }

  renitialiser() {
    this.addform.reset();
  }

  // Add User
  addUser() {
    if (this.addform.invalid) {
      return;
    }

    const newUser = {
      firstName: this.addform.get('firstname')?.value,
      lastName: this.addform.get('lastname')?.value,
      email: this.addform.get('email')?.value,
      password: this.addform.get('password')?.value,
      phone: this.addform.get('phone')?.value,
      roleId: this.addform.get('roleId')?.value
    };

    this.service.add(newUser).subscribe({
      next: () => {
        this.modalService.dismissAll();
        this.renitialiser();
        Swal.fire({
          icon: 'success',
          title: 'Utilisateur ajouté',
          customClass: { confirmButton: 'btn btn-success' }
        });
        this.getUsers();
      },
      error: (err) => {
        Swal.fire({
          icon: 'error',
          title: 'Erreur',
          text: err.error?.message || 'Erreur lors de l\'ajout',
          customClass: { confirmButton: 'btn btn-success' }
        });
      }
    });
  }
}

