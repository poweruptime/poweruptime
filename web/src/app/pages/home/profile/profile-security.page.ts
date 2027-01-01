import {ChangeDetectionStrategy, Component, inject, viewChild} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';

import {BackendType} from '@app/api';
import {MFACard, ProfilePasswordEditForm} from '@app/components/profile';
import {PageHeader} from '@app/components/settings';
import {ProfileEditStore} from '@app/services';

@Component({
  template: `
    <pu-page-header
      [title]="'general.security' | transloco"
      [description]="'profile.securityDescription' | transloco" />
    <div class="grid gap-6">
      <pu-mfa-card />
      <pu-profile-password-form
        [isSaving]="profileEditStore.isPending()"
        (submitCreate)="updatePassword($event)" />
    </div>
  `,
  selector: 'pu-profile-security-page',
  providers: [ProfileEditStore],
  imports: [TranslocoPipe, PageHeader, MFACard, ProfilePasswordEditForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileSecurityPage {
  protected readonly profileEditStore = inject(ProfileEditStore);
  private readonly passwordForm = viewChild(ProfilePasswordEditForm);

  protected updatePassword(body: BackendType['UpdatePasswordDto']) {
    this.profileEditStore.updatePassword({body, onSuccess: () => this.passwordForm()?.reset()});
  }
}
