import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { UserProfile } from 'app/models/app-models';
import { UserListService } from '../user/user-list/user-list.service';
import { RoleService, Role, Permission } from './role.service';
import { HttpClient } from '@angular/common/http';
import { environment } from 'environments/environment';
import Swal from 'sweetalert2';
import { TranslateService } from '@ngx-translate/core';
import { CoreTranslationService } from '@core/services/translation.service';
import { locale as français } from 'app/main/pages/i18n/fr';
import { locale as english } from 'app/main/pages/i18n/en';
import { locale as arabic } from 'app/main/pages/i18n/ar';

// Interface for UI Permission Grouping
interface PermissionGroup {
  module: string;
  permissions: { id: string; name: string; selected: boolean }[];
}

// Interface for Role UI Display (simplified)
interface RoleUI {
  id?: number;
  name: string;
  permissionNames: string[]; // Permission names for UI
  userCount?: number;
}

@Component({
  selector: 'app-parametres',
  templateUrl: './parametres.component.html',
  styleUrls: ['./parametres.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class ParametresComponent implements OnInit {

  // Tabs
  activeTab: 'users' | 'roles' = 'users';

  // Users Data
  users: UserProfile[] = [];
  filteredUsers: UserProfile[] = [];
  searchTerm: string = '';

  // Roles Data
  roles: RoleUI[] = [];
  backendRoles: Role[] = []; // Store backend roles separately

  // Available Permissions - Loaded from Backend
  availablePermissions: PermissionGroup[] = [];
  allPermissionsFlat: { id: string; name: string; module: string; displayName: string }[] = [];

  accountStatusOptions = [
    { value: true, label: 'PARAMETRES.ACTIVE' },
    { value: false, label: 'PARAMETRES.INACTIVE' }
  ];

  // Modals
  showModal = false;
  showRoleModal = false;
  isEditMode = false;

  // Forms
  userForm: FormGroup;
  roleForm: FormGroup;

  submitted = false;
  currentUser: UserProfile | null = null;
  currentRole: RoleUI | null = null;

  // Delete Logic Integration
  showDeleteUserModal = false;
  showDeleteRoleModal = false;
  userToDelete: UserProfile | null = null;
  roleToDelete: RoleUI | null = null;
  isDeleting = false;

  // Password Logic
  showPassword = false;

  constructor(
    private userService: UserListService,
    private roleService: RoleService,
    private fb: FormBuilder,
    private http: HttpClient,
    private translateService: TranslateService,
    private _coreTranslationService: CoreTranslationService
  ) {
    this._coreTranslationService.translate(français, english, arabic);
    // User Form
    this.userForm = this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.minLength(6)]],
      role: ['', Validators.required],
      phone: [''],
      enabled: [true]
    });

    // Role Form
    this.roleForm = this.fb.group({
      name: ['', Validators.required],
      permissions: [[]] // Stores array of permission IDs
    });
  }

  get f() { return this.userForm.controls; }
  get r() { return this.roleForm.controls; }

  ngOnInit(): void {
    this.loadUsers();
    this.loadRoles();
    this.loadPermissions();
  }

  // --- TABS ---
  setActiveTab(tab: 'users' | 'roles') {
    this.activeTab = tab;
  }

  // --- USER LOGIC ---
  loadUsers() {
    this.userService.getAllUsers().subscribe({
      next: (data) => {
        this.users = data;
        this.filterUsers();
      },
      error: (err) => console.error('Failed to load users', err)
    });
  }

  filterUsers() {
    const term = this.searchTerm.toLowerCase();
    this.filteredUsers = this.users.filter(u =>
    (u.firstName?.toLowerCase().includes(term) ||
      u.lastName?.toLowerCase().includes(term) ||
      u.email?.toLowerCase().includes(term))
    );
  }

  openUserModal(user?: UserProfile) {
    this.submitted = false;
    this.userForm.reset({ enabled: true, role: '' });
    this.showPassword = false;

    if (user) {
      this.isEditMode = true;
      this.currentUser = user;
      this.userForm.patchValue({
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        phone: user.phone || '',
        enabled: user.enabled
      });
      this.userForm.get('password')?.clearValidators();
    } else {
      this.isEditMode = false;
      this.currentUser = null;
      this.userForm.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
    }
    this.userForm.get('password')?.updateValueAndValidity();
    this.showModal = true;
  }

  closeModal() {
    this.showModal = false;
  }

  saveUser() {
    this.submitted = true;
    if (this.userForm.invalid) return;

    const formData = this.userForm.value;

    if (this.isEditMode && this.currentUser) {
      const updateData: any = {
        id: this.currentUser.id,
        email: formData.email,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
        role: formData.role,
        enabled: formData.enabled,
        photo: this.currentUser.photo
      };

      if (formData.password && formData.password.length >= 6) {
        updateData.password = formData.password;
      }

      this.userService.update(this.currentUser.id!, updateData).subscribe({
        next: () => {
          this.loadUsers();
          this.closeModal();
          Swal.fire(this.translateService.instant('COMMON.SUCCESS'), this.translateService.instant('PARAMETRES.SAVE_SUCCESS'), 'success');
        },
        error: (err) => {
          console.error(err);
          Swal.fire(this.translateService.instant('COMMON.ERROR'), this.translateService.instant('PARAMETRES.LOAD_ERROR'), 'error');
        }
      });
    } else {
      const registerRequest = {
        email: formData.email,
        password: formData.password,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone || '',
        roleId: this.backendRoles.find(r => r.name === formData.role)?.id
      };

      this.http.post(`${environment.apiUrl}/users`, registerRequest).subscribe({
        next: () => {
          this.loadUsers();
          this.closeModal();
          Swal.fire(this.translateService.instant('COMMON.SUCCESS'), this.translateService.instant('PARAMETRES.SAVE_SUCCESS'), 'success');
        },
        error: (err) => {
          console.error(err);
          Swal.fire(this.translateService.instant('COMMON.ERROR'), err.error?.message || this.translateService.instant('PARAMETRES.LOAD_ERROR'), 'error');
        }
      });
    }
  }

  confirmDeleteUser(user: UserProfile) {
    this.userToDelete = user;
    this.showDeleteUserModal = true;
  }

  cancelDeleteUser() {
    this.showDeleteUserModal = false;
    this.userToDelete = null;
  }

  deleteUserExec() {
    if (!this.userToDelete) return;
    this.isDeleting = true;
    this.userService.delete(this.userToDelete.id!).subscribe({
      next: () => {
        this.loadUsers();
        this.cancelDeleteUser();
        this.isDeleting = false;
        Swal.fire(this.translateService.instant('COMMON.SUCCESS'), this.translateService.instant('PARAMETRES.DELETE_SUCCESS'), 'success');
      },
      error: () => {
        this.isDeleting = false;
        Swal.fire(this.translateService.instant('COMMON.ERROR'), this.translateService.instant('ABONNEMENTS.DELETE_ERROR'), 'error');
      }
    });
  }

  // --- ROLE LOGIC ---

  loadRoles() {
    this.roleService.getAllRoles().subscribe({
      next: (data) => {
        this.backendRoles = data;
        this.roles = data.map(r => ({
          id: r.id,
          name: r.name,
          permissionNames: r.permissions.map(p => this.translatePermission(p.name)),
          userCount: r.userCount || 0
        }));
      },
      error: (err) => console.error('Failed to load roles', err)
    });
  }

  translatePermission(permName: string): string {
    const parts = permName.split(':');
    if (parts.length === 2) {
      const moduleKey = parts[0];
      const action = parts[1];
      let moduleName = this.translateService.instant('MENU.' + moduleKey.toUpperCase());
      if (moduleKey === 'sub') moduleName = this.translateService.instant('MENU.ABONNEMENTS');
      if (moduleKey === 'offre') moduleName = this.translateService.instant('MENU.OFFRES');

      const actionNames: { [key: string]: string } = {
        'read': this.translateService.instant('COMMON.DETAILS'),
        'create': this.translateService.instant('COMMON.ADD'),
        'edit': this.translateService.instant('COMMON.EDIT'),
        'delete': this.translateService.instant('COMMON.DELETE'),
        'validate': this.translateService.instant('COMMON.CONFIRM')
      };
      const actionName = actionNames[action] || action;
      return `${moduleName} - ${actionName}`;
    }
    return permName;
  }

  translateRole(role: string | undefined): string {
    if (!role || role === '') return this.translateService.instant('PARAMETRES.SELECT_ROLE');
    const key = 'ROLES.' + role.toUpperCase();
    const translated = this.translateService.instant(key);
    return translated === key ? role : translated;
  }

  loadPermissions() {
    this.roleService.getAllPermissions().subscribe({
      next: (permissions) => {
        const groupMap = new Map<string, { id: string; name: string; selected: boolean }[]>();
        permissions.forEach(p => {
          const parts = p.name.split(':');
          if (parts.length === 2) {
            const moduleKey = parts[0];
            const action = parts[1];
            const moduleName = this.translateService.instant('MENU.' + moduleKey.toUpperCase());
            const actionNames: { [key: string]: string } = {
              'read': this.translateService.instant('COMMON.DETAILS'),
              'create': this.translateService.instant('COMMON.ADD'),
              'edit': this.translateService.instant('COMMON.EDIT'),
              'delete': this.translateService.instant('COMMON.DELETE'),
              'validate': this.translateService.instant('COMMON.CONFIRM')
            };
            const actionName = actionNames[action] || action;
            let finalModuleName = moduleName;
            if (moduleKey === 'sub') finalModuleName = this.translateService.instant('MENU.ABONNEMENTS');
            if (moduleKey === 'offre') finalModuleName = this.translateService.instant('MENU.OFFRES');
            if (!groupMap.has(finalModuleName)) groupMap.set(finalModuleName, []);
            groupMap.get(finalModuleName)!.push({ id: p.name, name: actionName, selected: false });
          }
        });
        this.availablePermissions = Array.from(groupMap.entries()).map(([module, perms]) => ({ module, permissions: perms }));
        this.allPermissionsFlat = [];
        this.availablePermissions.forEach(group => {
          group.permissions.forEach(p => {
            this.allPermissionsFlat.push({ id: p.id, name: p.name, module: group.module, displayName: `${group.module} - ${p.name}` });
          });
        });
      },
      error: (err) => console.error('Failed to load permissions', err)
    });
  }

  openRoleModal(roleUI?: RoleUI) {
    this.submitted = false;
    if (roleUI) {
      this.isEditMode = true;
      this.currentRole = roleUI;
      const backendRole = this.backendRoles.find(r => r.id === roleUI.id);
      this.roleForm.patchValue({
        name: roleUI.name,
        permissions: backendRole ? backendRole.permissions.map(p => p.name) : []
      });
    } else {
      this.isEditMode = false;
      this.currentRole = null;
      this.roleForm.reset({ permissions: [] });
    }
    this.showRoleModal = true;
  }

  closeRoleModal() {
    this.showRoleModal = false;
  }

  saveRole() {
    this.submitted = true;
    if (this.roleForm.invalid) return;
    const selectedPerms: string[] = this.roleForm.value.permissions || [];
    const roleData = { name: this.roleForm.value.name, permissions: selectedPerms };

    if (this.isEditMode && this.currentRole && this.currentRole.id) {
      this.roleService.updateRole(this.currentRole.id, roleData).subscribe({
        next: () => {
          this.loadRoles();
          this.closeRoleModal();
          Swal.fire(this.translateService.instant('COMMON.SUCCESS'), this.translateService.instant('PARAMETRES.SAVE_SUCCESS'), 'success');
        },
        error: (err) => {
          console.error(err);
          Swal.fire(this.translateService.instant('COMMON.ERROR'), this.translateService.instant('PARAMETRES.LOAD_ERROR'), 'error');
        }
      });
    } else {
      this.roleService.createRole(roleData).subscribe({
        next: () => {
          this.loadRoles();
          this.closeRoleModal();
          Swal.fire(this.translateService.instant('COMMON.SUCCESS'), this.translateService.instant('PARAMETRES.SAVE_SUCCESS'), 'success');
        },
        error: (err) => {
          console.error(err);
          Swal.fire(this.translateService.instant('COMMON.ERROR'), this.translateService.instant('PARAMETRES.LOAD_ERROR'), 'error');
        }
      });
    }
  }

  confirmDeleteRole(role: RoleUI) {
    this.roleToDelete = role;
    this.showDeleteRoleModal = true;
  }

  cancelDeleteRole() {
    this.showDeleteRoleModal = false;
    this.roleToDelete = null;
  }

  deleteRoleExec() {
    if (!this.roleToDelete || !this.roleToDelete.id) return;
    this.isDeleting = true;
    this.roleService.deleteRole(this.roleToDelete.id).subscribe({
      next: () => {
        this.loadRoles();
        this.cancelDeleteRole();
        this.isDeleting = false;
        Swal.fire(this.translateService.instant('COMMON.SUCCESS'), this.translateService.instant('PARAMETRES.SAVE_SUCCESS'), 'success');
      },
      error: (err) => {
        this.isDeleting = false;
        const errorMsg = err.error?.message || this.translateService.instant('PARAMETRES.LOAD_ERROR');
        Swal.fire(this.translateService.instant('COMMON.ERROR'), errorMsg, 'error');
      }
    });
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }
}
