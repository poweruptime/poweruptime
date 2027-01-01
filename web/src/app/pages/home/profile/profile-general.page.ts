import {ChangeDetectionStrategy, Component, inject, viewChild} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {InitialsPipe} from '@spartan-ng/brain/avatar';
import {HlmAvatarImports} from '@spartan-ng/helm/avatar';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';

import {BackendType} from '@app/api';
import {AppearanceCard, ProfileEmailEditForm} from '@app/components/profile';
import {PageHeader, SettingsCard} from '@app/components/settings';
import {ProfileEditStore, ProfileStore} from '@app/services';

@Component({
  template: `
    <pu-page-header
      [title]="'profile.settings' | transloco"
      [description]="'profile.description' | transloco" />

    <div class="grid gap-6">
      @if (profileStore.email(); as email) {
        @let name = profileStore.name() ?? '';
        <pu-settings-card
          [title]="'profile.account.title' | transloco"
          [description]="'profile.account.description' | transloco"
          icon="bootstrapPersonCircle">
          <div class="flex items-center gap-4">
            <hlm-avatar class="size-14 rounded-xl after:rounded-xl">
              <span class="rounded-xl text-lg" hlmAvatarFallback>{{ name | initials }}</span>
            </hlm-avatar>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-base font-semibold">{{ name }}</span>
                @if (profileStore.role() === 'ADMIN') {
                  <span hlmBadge variant="secondary">{{ 'general.systemAdmin' | transloco }}</span>
                }
              </div>
              <p class="text-muted-foreground wrap-anywhere">{{ email }}</p>
            </div>
          </div>
        </pu-settings-card>

        <pu-appearance-card />

        <pu-profile-email-form
          [email]="email"
          [isSaving]="profileEditStore.isPending()"
          (submitCreate)="changeEmail($event)" />
      } @else {
        <hlm-skeleton class="h-44 w-full rounded-xl" />
        <hlm-skeleton class="h-44 w-full rounded-xl" />
        <hlm-skeleton class="h-72 w-full rounded-xl" />
      }
    </div>
  `,
  selector: 'pu-profile-general-page',
  providers: [ProfileEditStore],
  imports: [
    TranslocoPipe,
    InitialsPipe,
    AppearanceCard,
    ProfileEmailEditForm,
    PageHeader,
    SettingsCard,
    HlmAvatarImports,
    HlmBadgeImports,
    HlmSkeletonImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileGeneralPage {
  protected readonly profileStore = inject(ProfileStore);
  protected readonly profileEditStore = inject(ProfileEditStore);
  private readonly emailForm = viewChild(ProfileEmailEditForm);

  constructor() {
    this.profileStore.loadProfile();
  }

  protected changeEmail(body: BackendType['UpdateEmailDto']) {
    this.profileEditStore.requestEmailChange({body, onSuccess: () => this.emailForm()?.reset()});
  }
}
