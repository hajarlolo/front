import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { UserProfile } from 'app/models/app-models';
import { UserListService } from '../user/user-list/user-list.service';
import { RoleService, Role, Permission } from './role.service';
import { HttpClient } from '@angular/common/http';
import { environment } from 'environments/environment';
import Swal from 'sweetalert2';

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
    private http: HttpClient
  ) {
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
      const updateData = { ...this.currentUser, ...formData };
      this.userService.update(this.currentUser.id!, updateData).subscribe({
        next: () => {
          this.loadUsers();
          this.closeModal();
          Swal.fire('Succès', 'Utilisateur modifié avec succès', 'success');
        },
        error: (err) => Swal.fire('Erreur', 'Impossible de modifier l\'utilisateur', 'error')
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
          Swal.fire('Succès', 'Utilisateur ajouté avec succès', 'success');
        },
        error: (err) => {
          console.error(err);
          Swal.fire('Erreur', err.error?.message || 'Impossible d\'ajouter l\'utilisateur', 'error');
        }
      });
    }
  }

  deleteUser(user: UserProfile) {
    Swal.fire({
      title: 'Êtes-vous sûr?',
      text: "Cette action est irréversible!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Oui, supprimer!',
      cancelButtonText: 'Annuler'
    }).then((result) => {
      if (result.isConfirmed) {
        this.userService.delete(user.id!).subscribe({
          next: () => {
            this.loadUsers();
            Swal.fire('Supprimé!', 'L\'utilisateur a été supprimé.', 'success');
          },
          error: () => Swal.fire('Erreur', 'Erreur lors de la suppression.', 'error')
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
          permissionNames: r.permissions.map(p => p.name),
          userCount: 0 // TODO: Get from backend if available
        }));
      },
      error: (err) => console.error('Failed to load roles', err)
    });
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

            // Map module keys to display names
            const moduleNames: { [key: string]: string } = {
              'offer': 'Offres',
              'user': 'Utilisateurs',
              'sub': 'Abonnements',
              'subscription': 'Abonnements',
              'technology': 'Technologies',
              'payment': 'Paiements',
              'client': 'Clients'
            };

            // Map action keys to display names
            const actionNames: { [key: string]: string } = {
              'read': 'Voir',
              'create': 'Créer',
              'edit': 'Modifier',
              'delete': 'Supprimer',
              'validate': 'Valider'
            };

            const moduleName = moduleNames[moduleKey] || moduleKey;
            const actionName = actionNames[action] || action;

            if (!groupMap.has(moduleName)) {
              groupMap.set(moduleName, []);
            }

            groupMap.get(moduleName)!.push({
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
      this.roleForm.patchValue({ name: role.name });
      // Restore selected permissions
      this.availablePermissions.forEach(group => {
        group.permissions.forEach(p => {
          if (role.permissionNames.includes(p.id)) {
            p.selected = true;
          }
        });
      });
    } else {
      this.isEditMode = false;
      this.currentRole = null;
      this.roleForm.reset();
    }
    this.showRoleModal = true;
  }

  closeRoleModal() {
    this.showRoleModal = false;
  }

  togglePermission(permId: string) {
    // This is visual only, binding via ngModel in template
  }

  resetPermissionsUI() {
    this.availablePermissions.forEach(g => g.permissions.forEach(p => p.selected = false));
  }

  saveRole() {
    this.submitted = true;
    if (this.roleForm.invalid) return;

    // Collect selected permissions
    const selectedPerms: string[] = [];
    this.availablePermissions.forEach(g => {
      g.permissions.forEach(p => {
        if (p.selected) selectedPerms.push(p.id);
      });
    });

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
          Swal.fire('Succès', 'Rôle modifié avec succès', 'success');
        },
        error: (err) => {
          console.error(err);
          Swal.fire('Erreur', 'Impossible de modifier le rôle', 'error');
        }
      });
    } else {
      // Create new role
      this.roleService.createRole(roleData).subscribe({
        next: () => {
          this.loadRoles();
          this.closeRoleModal();
          Swal.fire('Succès', 'Rôle créé avec succès', 'success');
        },
        error: (err) => {
          console.error(err);
          Swal.fire('Erreur', 'Impossible de créer le rôle', 'error');
        }
      });
    }
  }

  deleteRole(role: RoleUI) {
    if (!role.id) return;

    Swal.fire({
      title: 'Êtes-vous sûr?',
      text: "Tous les utilisateurs avec ce rôle devront être réassignés!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Oui, supprimer!',
      cancelButtonText: 'Annuler'
    }).then((result) => {
      if (result.isConfirmed && role.id) {
        this.roleService.deleteRole(role.id).subscribe({
          next: () => {
            this.loadRoles();
            Swal.fire('Supprimé!', 'Le rôle a été supprimé.', 'success');
          },
          error: (err) => {
            console.error(err);
            Swal.fire('Erreur', 'Impossible de supprimer le rôle', 'error');
          }
        });
      }
    });
  }
}
