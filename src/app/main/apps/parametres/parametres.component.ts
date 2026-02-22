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
      role: ['', Validators.required], // This will select from dynamic roles eventually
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
      // Update User
      const updateData = {
        id: this.currentUser.id,
        email: formData.email,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
        role: formData.role,
        enabled: formData.enabled,
        photo: this.currentUser.photo // Preserve existing photo if not changed
      };

      this.userService.update(this.currentUser.id!, updateData as any).subscribe({
        next: () => {
          this.loadUsers();
          this.closeModal();
          Swal.fire(
            this.translateService.instant('COMMON.SUCCESS'),
            this.translateService.instant('PARAMETRES.SAVE_SUCCESS'),
            'success'
          );
        },
        error: (err) => {
          console.error('Update error', err);
          Swal.fire(
            this.translateService.instant('COMMON.ERROR'),
            this.translateService.instant('PARAMETRES.LOAD_ERROR'),
            'error'
          );
        }
      });
    } else {
      // Create User using new API
      const registerRequest = {
        email: formData.email,
        password: formData.password,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone || '',
        roleId: this.roles.find(r => r.name === formData.role)?.id
      };

      this.http.post(`${environment.apiUrl}/users`, registerRequest).subscribe({
        next: () => {
          this.loadUsers();
          this.closeModal();
          Swal.fire(
            this.translateService.instant('COMMON.SUCCESS'),
            this.translateService.instant('PARAMETRES.SAVE_SUCCESS'),
            'success'
          );
        },
        error: (err) => {
          console.error(err);
          Swal.fire(
            this.translateService.instant('COMMON.ERROR'),
            err.error?.message || this.translateService.instant('PARAMETRES.LOAD_ERROR'),
            'error'
          );
        }
      });
    }
  }

  deleteUser(user: UserProfile) {
    Swal.fire({
      title: this.translateService.instant('TECHNOLOGIES.DELETE_TITLE'),
      text: this.translateService.instant('PARAMETRES.DELETE_USER_CONFIRM'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: this.translateService.instant('TECHNOLOGIES.DELETE_CONFIRM_BTN'),
      cancelButtonText: this.translateService.instant('COMMON.CANCEL')
    }).then((result) => {
      if (result.isConfirmed) {
        this.userService.delete(user.id!).subscribe({
          next: () => {
            this.loadUsers();
            Swal.fire(
              this.translateService.instant('COMMON.SUCCESS'),
              this.translateService.instant('PARAMETRES.DELETE_SUCCESS'),
              'success'
            );
          },
          error: () => Swal.fire(
            this.translateService.instant('COMMON.ERROR'),
            this.translateService.instant('ABONNEMENTS.DELETE_ERROR'),
            'error'
          )
        });
      }
    });
  }

  // --- ROLE LOGIC ---

  loadRoles() {
    this.roleService.getAllRoles().subscribe({
      next: (data) => {
        this.backendRoles = data;
        // Convert to UI format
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

      // Map module keys to translated display names
      let moduleName = this.translateService.instant('MENU.' + moduleKey.toUpperCase());
      if (moduleKey === 'sub') moduleName = this.translateService.instant('MENU.ABONNEMENTS');
      if (moduleKey === 'offre') moduleName = this.translateService.instant('MENU.OFFRES');

      // Map action keys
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
    if (!role) return 'N/A';
    const key = 'ROLES.' + role.toUpperCase();
    const translated = this.translateService.instant(key);
    return translated === key ? role : translated;
  }

  loadPermissions() {
    this.roleService.getAllPermissions().subscribe({
      next: (permissions) => {
        // Group permissions by module (extracted from permission name prefix)
        const groupMap = new Map<string, { id: string; name: string; selected: boolean }[]>();

        permissions.forEach(p => {
          // Extract module from permission name (e.g., "offer:read" -> "offer")
          const parts = p.name.split(':');
          if (parts.length === 2) {
            const moduleKey = parts[0];
            const action = parts[1];

            // Map module keys to translated display names
            const moduleName = this.translateService.instant('MENU.' + moduleKey.toUpperCase());

            // Map action keys to translated actions
            const actionNames: { [key: string]: string } = {
              'read': this.translateService.instant('COMMON.DETAILS'),
              'create': this.translateService.instant('COMMON.ADD'),
              'edit': this.translateService.instant('COMMON.EDIT'),
              'delete': this.translateService.instant('COMMON.DELETE'),
              'validate': this.translateService.instant('COMMON.CONFIRM')
            };

            const actionName = actionNames[action] || action;

            // Special cases for module mapping if MENU doesn't match
            let finalModuleName = moduleName;
            if (moduleKey === 'sub') finalModuleName = this.translateService.instant('MENU.ABONNEMENTS');
            if (moduleKey === 'offre') finalModuleName = this.translateService.instant('MENU.OFFRES');

            if (!groupMap.has(finalModuleName)) {
              groupMap.set(finalModuleName, []);
            }

            groupMap.get(finalModuleName)!.push({
              id: p.name,
              name: actionName,
              selected: false
            });
          }
        });

        // Convert map to array
        this.availablePermissions = Array.from(groupMap.entries()).map(([module, perms]) => ({
          module,
          permissions: perms
        }));

        // Create flat list for NgSelect with grouping
        this.allPermissionsFlat = [];
        this.availablePermissions.forEach(group => {
          group.permissions.forEach(p => {
            this.allPermissionsFlat.push({
              id: p.id,
              name: p.name, // e.g. "Voir"
              module: group.module, // e.g. "Offres"
              displayName: `${group.module} - ${p.name}` // for search if needed
            });
          });
        });

        console.log('Permissions loaded from backend:', this.availablePermissions);
      },
      error: (err) => console.error('Failed to load permissions', err)
    });
  }

  openRoleModal(role?: RoleUI) {
    this.submitted = false;
    this.resetPermissionsUI();

    if (role) {
      this.isEditMode = true;
      this.currentRole = role;
      this.roleForm.patchValue({
        name: role.name,
        permissions: role.permissionNames // This assumes permissionNames contains IDs or names that match bindValue
        // WARNING: role.permissionNames currently stores names (e.g. "offer:read"). 
        // If bindValue is 'id' (which is the permission name like "offer:read"), this works.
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

  // togglePermission and resetPermissionsUI are no longer needed for NgSelect but kept to rely on existing patterns if needed
  togglePermission(permId: string) { }

  resetPermissionsUI() { }

  saveRole() {
    this.submitted = true;
    if (this.roleForm.invalid) return;

    // Collect selected permissions from form
    const selectedPerms: string[] = this.roleForm.value.permissions || [];

    const roleData = {
      name: this.roleForm.value.name,
      permissions: selectedPerms
    };

    if (this.isEditMode && this.currentRole && this.currentRole.id) {
      // Update existing role
      this.roleService.updateRole(this.currentRole.id, roleData).subscribe({
        next: () => {
          this.loadRoles();
          this.closeRoleModal();
          Swal.fire(
            this.translateService.instant('COMMON.SUCCESS'),
            this.translateService.instant('PARAMETRES.SAVE_SUCCESS'),
            'success'
          );
        },
        error: (err) => {
          console.error(err);
          Swal.fire(
            this.translateService.instant('COMMON.ERROR'),
            this.translateService.instant('PARAMETRES.LOAD_ERROR'),
            'error'
          );
        }
      });
    } else {
      // Create new role
      this.roleService.createRole(roleData).subscribe({
        next: () => {
          this.loadRoles();
          this.closeRoleModal();
          Swal.fire(
            this.translateService.instant('COMMON.SUCCESS'),
            this.translateService.instant('PARAMETRES.SAVE_SUCCESS'),
            'success'
          );
        },
        error: (err) => {
          console.error(err);
          Swal.fire(
            this.translateService.instant('COMMON.ERROR'),
            this.translateService.instant('PARAMETRES.LOAD_ERROR'),
            'error'
          );
        }
      });
    }
  }

  deleteRole(role: RoleUI) {
    if (!role.id) return;

    Swal.fire({
      title: this.translateService.instant('TECHNOLOGIES.DELETE_TITLE'),
      text: this.translateService.instant('PARAMETRES.DELETE_ROLE_CONFIRM'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: this.translateService.instant('TECHNOLOGIES.DELETE_CONFIRM_BTN'),
      cancelButtonText: this.translateService.instant('COMMON.CANCEL')
    }).then((result) => {
      if (result.isConfirmed && role.id) {
        this.roleService.deleteRole(role.id).subscribe({
          next: () => {
            this.loadRoles();
            Swal.fire(
              this.translateService.instant('COMMON.SUCCESS'),
              this.translateService.instant('PARAMETRES.SAVE_SUCCESS'), // Reuse success
              'success'
            );
          },
          error: (err) => {
            console.error(err);
            const errorMsg = err.error?.message || this.translateService.instant('PARAMETRES.LOAD_ERROR');
            Swal.fire(this.translateService.instant('COMMON.ERROR'), errorMsg, 'error');
          }
        });
      }
    });
  }
}
