import { Component, OnInit, HostListener } from '@angular/core';
import { TechnologyService } from 'app/services/technology.service';
import { Technology } from 'app/models/app-models';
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

  // History Modal
  public isHistoryModalOpen: boolean = false;
  public selectedGroupVersions: Technology[] = [];
  public selectedGroupRootId: number | null = null;

  // Detail Modal
  public isDetailModalOpen: boolean = false;
  public selectedTechnology: Technology | null = null;

  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    this.checkScreenSize();
  }

  constructor(
    private technologyService: TechnologyService,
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
      version: [''],
      photo: [''],
      apiUrl: [''],
      disponible: [true]
    });
  }

  public hasPermission(permission: string): boolean {
    const user = this._authService.currentUserValue;
    if (!user) return false;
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
        this.loading = false;
      },
      error: (error) => {
        this.toastr.error(this.translateService.instant('TECHNOLOGIES.LOAD_ERROR'), this.translateService.instant('COMMON.ERROR'));
        this.loading = false;
      }
    });
  }

  get uniqueTechGroups(): Technology[] {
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
      // 2. If no active version, find the LATEST version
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

    return representatives.filter(tech =>
      tech.nom.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
      (tech.categorie?.toLowerCase() || '').includes(this.searchTerm.toLowerCase())
    );
  }

  get filteredTechnologies() {
    return this.uniqueTechGroups;
  }

  openAddModal() {
    this.isEditMode = false;
    this.currentTech = null;
    this.techForm.reset({
      nom: '',
      categorie: '',
      description: '',
      version: '1.0',
      photo: '',
      apiUrl: '',
      disponible: true
    });
    this.isModalOpen = true;
  }

  openEditModal(tech: Technology) {
    this.isEditMode = true;
    this.currentTech = tech;

    const versionStr = tech.version ? tech.version.toString() : '';
    let currentVerNum = 1;
    if (versionStr) {
      const matches = versionStr.match(/\d+/);
      if (matches) currentVerNum = parseInt(matches[0], 10);
    }
    const nextVersion = `V${currentVerNum + 1}`;

    this.techForm.patchValue({
      nom: tech.nom,
      categorie: tech.categorie,
      description: tech.description,
      version: nextVersion,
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

  // History & Versioning
  openHistoryModal(tech: Technology) {
    const targetRootId = tech.rootId || tech.id!;
    this.selectedGroupRootId = targetRootId;
    this.selectedGroupVersions = this.technologies.filter(t => (t.rootId || t.id!) === targetRootId)
      .sort((a, b) => {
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

  // Detail Modal
  openDetailModal(tech: Technology) {
    this.selectedTechnology = tech;
    this.isDetailModalOpen = true;
  }

  closeDetailModal() {
    this.isDetailModalOpen = false;
    this.selectedTechnology = null;
  }

  prepareNewVersion() {
    if (this.selectedGroupVersions.length > 0) {
      const latest = this.selectedGroupVersions[0];
      this.openEditModal(latest);
      this.closeHistoryModal();
    }
  }

  saveTechnology() {
    if (this.techForm.invalid) {
      this.toastr.warning(this.translateService.instant('TECHNOLOGIES.REQUIRED_FIELDS'), this.translateService.instant('COMMON.WARNING'));
      return;
    }

    const techData: Technology = this.techForm.value;

    if (this.isEditMode && this.currentTech) {
      this.technologyService.update(this.currentTech.id!, techData).subscribe({
        next: () => {
          Swal.fire({
            icon: 'success',
            title: this.translateService.instant('TECHNOLOGIES.EDIT_SUCCESS'),
            customClass: { confirmButton: 'btn btn-success' }
          });
          this.loadTechnologies();
          this.closeModal();
        },
        error: () => this.toastr.error(this.translateService.instant('TECHNOLOGIES.EDIT_ERROR'), this.translateService.instant('COMMON.ERROR'))
      });
    } else {
      this.technologyService.create(techData).subscribe({
        next: () => {
          Swal.fire({
            icon: 'success',
            title: this.translateService.instant('TECHNOLOGIES.CREATE_SUCCESS'),
            customClass: { confirmButton: 'btn btn-success' }
          });
          this.loadTechnologies();
          this.closeModal();
        },
        error: () => this.toastr.error(this.translateService.instant('TECHNOLOGIES.CREATE_ERROR'), this.translateService.instant('COMMON.ERROR'))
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

  deleteTechnology(id: number) {
    Swal.fire({
      title: this.translateService.instant('TECHNOLOGIES.DELETE_TITLE'),
      text: this.translateService.instant('TECHNOLOGIES.DELETE_TEXT'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: this.translateService.instant('TECHNOLOGIES.DELETE_CONFIRM_BTN'),
      cancelButtonText: this.translateService.instant('TECHNOLOGIES.DELETE_CANCEL'),
      customClass: {
        confirmButton: 'btn btn-danger',
        cancelButton: 'btn btn-secondary'
      }
    }).then((result) => {
      if (result.isConfirmed) {
        this.technologyService.delete(id).subscribe({
          next: () => {
            this.toastr.success(this.translateService.instant('TECHNOLOGIES.DELETE_SUCCESS'), this.translateService.instant('COMMON.SUCCESS'));
            this.loadTechnologies();
            if (this.isHistoryModalOpen) {
              this.selectedGroupVersions = this.selectedGroupVersions.filter(v => v.id !== id);
              if (this.selectedGroupVersions.length === 0) this.closeHistoryModal();
            }
          },
          error: (err) => {
            const message = err.error?.message || err.error?.error || this.translateService.instant('COMMON.ERROR');
            if (message.includes('liée') || message.includes('plans')) {
              Swal.fire({
                icon: 'error',
                title: this.translateService.instant('TECHNOLOGIES.DELETE_IMPOSSIBLE'),
                text: this.translateService.instant('TECHNOLOGIES.DELETE_USED'),
                customClass: { confirmButton: 'btn btn-primary' }
              });
            } else {
              this.toastr.error(message, this.translateService.instant('COMMON.ERROR'));
            }
          }
        });
      }
    });
  }
}
