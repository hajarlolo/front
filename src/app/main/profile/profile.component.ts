import { Component, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CoreTranslationService } from '@core/services/translation.service';
import { TranslateService } from '@ngx-translate/core';
import { FormBuilder, FormGroup, NgForm, Validators } from '@angular/forms';
import { AuthenticationService } from 'app/auth/service';
import { UserListService } from 'app/main/apps/user/user-list/user-list.service';
import { UserProfile } from 'app/models/app-models';
import Swal from 'sweetalert2';
import { locale as français } from 'app/main/apps/user/i18N/fr';
import { locale as arabic } from 'app/main/apps/user/i18N/ar';
import { locale as english } from 'app/main/apps/user/i18N/en';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {

  public contentHeader: object;
  public profile: UserProfile;
  public avatarImage: string = "assets/images/portrait/small/avatar-s-11.jpg";

  public passwordForm: FormGroup;
  public passwordTextTypeOld = false;
  public passwordTextTypeNew = false;
  public passwordTextTypeRetype = false;

  constructor(
    private _coreTranslationService: CoreTranslationService,
    private translateService: TranslateService,
    private router: Router,
    private route: ActivatedRoute,
    private userService: UserListService,
    private authService: AuthenticationService,
    private fb: FormBuilder
  ) {
    this._coreTranslationService.translate(arabic, français, english);

    this.passwordForm = this.fb.group({
      oldPassword: ["", Validators.required],
      newPassword: ["", [Validators.required, Validators.minLength(6)]],
      confirmPassword: ["", [Validators.required, Validators.minLength(6)]]
    }, {
      validator: this.ConfirmedValidator('newPassword', 'confirmPassword'),
    });
  }

  public hasPermission(permission: string): boolean {
    const user = this.authService.currentUserValue;
    if (!user) return false;

    // Strictly permission based as per instructions
    return user.permissions ? user.permissions.includes(permission) : false;
  }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.loadUser(params['id']);
      } else {
        // Load current user profile if no ID provided
        const currentUser = this.authService.currentUserValue;
        if (currentUser) {
          this.loadUser(currentUser.id);
        }
      }
    });

    this.contentHeader = {
      headerTitle: this.translateService.instant("MENU.PROFILE"),
      breadcrumb: {
        type: '',
        links: []
      }
    };
  }

  loadUser(id: number) {
    this.userService.getUser(id).subscribe({
      next: (user) => {
        this.profile = user;
        if (user.photo) {
          this.avatarImage = user.photo;
        }
      },
      error: (err) => {
        console.error('Error loading user profile', err);
        // Fallback to current user if ID fails or mismatch
        const currentUser = this.authService.currentUserValue;
        if (currentUser) {
          this.profile = {
            id: currentUser.id,
            firstName: currentUser.firstName,
            lastName: currentUser.lastName,
            email: currentUser.email,
            role: currentUser.role as any,
            enabled: currentUser.enabled,
            photo: currentUser.photo || currentUser.avatar,
            phone: currentUser.phone || '',
            emailVerified: true
          } as UserProfile;
          if (this.profile.photo) {
            this.avatarImage = this.profile.photo;
          }
        }
      }
    });
  }

  ConfirmedValidator(controlName: string, matchingControlName: string) {
    return (formGroup: FormGroup) => {
      const control = formGroup.controls[controlName];
      const matchingControl = formGroup.controls[matchingControlName];
      if (matchingControl.errors && !matchingControl.errors.confirmedValidator) {
        return;
      }
      if (control.value !== matchingControl.value) {
        matchingControl.setErrors({ confirmedValidator: true });
      } else {
        matchingControl.setErrors(null);
      }
    };
  }

  get new() { return this.passwordForm.get('newPassword'); }
  get old() { return this.passwordForm.get('oldPassword'); }
  get confirmNew() { return this.passwordForm.get('confirmPassword'); }

  togglePasswordTextTypeOld() { this.passwordTextTypeOld = !this.passwordTextTypeOld; }
  togglePasswordTextTypeNew() { this.passwordTextTypeNew = !this.passwordTextTypeNew; }
  togglePasswordTextTypeRetype() { this.passwordTextTypeRetype = !this.passwordTextTypeRetype; }

  onSubmitPassword() {
    if (this.passwordForm.invalid) return;

    const payload = {
      oldPassword: this.passwordForm.value.oldPassword,
      newPassword: this.passwordForm.value.newPassword
    };

    // This already calls /api/users/updatepass which is correct
    this.userService.updatePassword(payload).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: this.translateService.instant("MENU.MSGPASSSUCCES"),
          customClass: { confirmButton: 'btn btn-success' }
        });
        this.passwordForm.reset();
        Object.keys(this.passwordForm.controls).forEach(key => {
          this.passwordForm.get(key).setErrors(null);
        });
      },
      error: (err) => {
        console.error(err);
        Swal.fire({
          icon: 'error',
          title: this.translateService.instant("MENU.PASSWORDOLDNOTMATCH") || 'Erreur',
          text: err.error?.message || 'Vérifiez votre ancien mot de passe',
          customClass: { confirmButton: 'btn btn-danger' }
        });
      }
    });
  }

  updateProfile() {
    if (this.profile && this.profile.id) {
      const currentUser = this.authService.currentUserValue;

      // If editing self, use updateSelfProfile (/api/users/profile)
      // If editing someone else (Admin), use update (/api/users/{id})
      const isSelf = currentUser && currentUser.id === this.profile.id;
      const request = isSelf
        ? this.userService.updateSelfProfile(this.profile)
        : this.userService.update(this.profile.id, this.profile);

      request.subscribe({
        next: () => {
          Swal.fire({
            icon: 'success',
            title: this.translateService.instant("MENU.MSG3"),
            customClass: { confirmButton: 'btn btn-success' }
          });

          if (isSelf) {
            // Update global auth state if current user updated themselves
            this.authService.updateCurrentUser({
              photo: this.profile.photo,
              firstName: this.profile.firstName,
              lastName: this.profile.lastName,
              phone: this.profile.phone,
              fullname: this.profile.firstName + ' ' + this.profile.lastName
            });
          }

          if (this.profile.photo) {
            this.avatarImage = this.profile.photo;
          }
        },
        error: (err) => {
          Swal.fire({
            icon: 'error',
            title: 'Error updating profile',
            text: err.error?.message || 'Permission refusée',
            customClass: { confirmButton: 'btn btn-danger' }
          });
        }
      });
    }
  }

  uploadImage(event: any) {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      const reader = new FileReader();

      reader.onload = (e: any) => {
        const img = new Image();
        img.src = e.target.result;

        img.onload = () => {
          // Create canvas for resizing
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');

          // Target size (e.g., 200x200)
          const MAX_WIDTH = 200;
          const MAX_HEIGHT = 200;

          canvas.width = MAX_WIDTH;
          canvas.height = MAX_HEIGHT;

          if (ctx) {
            // Draw and resize
            ctx.drawImage(img, 0, 0, MAX_WIDTH, MAX_HEIGHT);

            // Export to base64 with 70% quality
            const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);

            this.avatarImage = compressedBase64;
            if (this.profile) {
              this.profile.photo = compressedBase64;
            }
          }
        };
      };
      reader.readAsDataURL(file);
    }
  }
}
