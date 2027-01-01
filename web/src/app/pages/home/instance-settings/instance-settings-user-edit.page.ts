import {ChangeDetectionStrategy, Component, computed, inject, input, signal} from '@angular/core';
import {Router} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';

import {PageHeader} from '@app/components/settings';
import {UserEditForm} from '@app/components/user';
import {UserEditStore} from '@app/services';
import {injectBreadcrumbName} from '@app/services/breadcrumb.service';

@Component({
  template: `
    @if (!userId()) {
      <pu-page-header
        [title]="'instanceSettings.inviteUser' | transloco"
        [description]="'user.create.description' | transloco" />
      <pu-user-edit-form
        [isSaving]="userEditStore.isPending()"
        [user]="undefined"
        (discard)="leave()"
        (submitCreate)="userEditStore.create($event)" />
    } @else if (userEditStore.user(); as user) {
      <pu-page-header
        [title]="user.name"
        [description]="'user.edit.description' | transloco: {email: user.email}">
        @if (!user.activated) {
          <span badge hlmBadge variant="secondary">{{ 'general.notActivated' | transloco }}</span>
        } @else if (user.role === 'ADMIN') {
          <span badge hlmBadge variant="secondary">{{ 'general.systemAdmin' | transloco }}</span>
        }
      </pu-page-header>
      <!-- A new form for every saved state, so that nothing of the old one is left -->
      @for (state of [saved()]; track state) {
        <pu-user-edit-form
          [isSaving]="userEditStore.isPending()"
          [user]="state.user"
          (discard)="version.set(version() + 1)"
          (submitUpdate)="userEditStore.update($event)" />
      }
    } @else {
      <div class="grid gap-6">
        <hlm-skeleton class="h-16 w-full max-w-md" />
        <hlm-skeleton class="h-44 w-full rounded-xl" />
        <hlm-skeleton class="h-72 w-full rounded-xl" />
      </div>
    }
  `,
  selector: 'pu-instance-settings-user-edit-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [UserEditStore],
  imports: [UserEditForm, PageHeader, HlmBadgeImports, HlmSkeletonImports, TranslocoPipe],
})
export class InstanceSettingsUserEditPage {
  private readonly router = inject(Router);
  protected readonly userEditStore = inject(UserEditStore);

  readonly userId = input<string>();

  protected readonly version = signal(0);
  protected readonly saved = computed(() => ({
    user: this.userEditStore.user(),
    version: this.version(),
  }));

  constructor() {
    this.userEditStore.loadById(this.userId);
    injectBreadcrumbName(() => (this.userId() ? this.userEditStore.user()?.name : undefined));
  }

  protected leave() {
    void this.router.navigate(['/settings/users']);
  }
}
