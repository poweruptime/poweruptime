import {ChangeDetectionStrategy, Component, computed, inject, input, signal} from '@angular/core';
import {Router} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmAlertImports} from '@spartan-ng/helm/alert';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';

import {NotificationMethodEditForm} from '@app/components/notification-method';
import {PageHeader} from '@app/components/settings';
import {NotificationSenderDataValueLabelPipe} from '@app/pipes';
import {MonitorsSearchStore, NotificationMethodEditStore, SelectedTeamStore} from '@app/services';
import {injectBreadcrumbName} from '@app/services/breadcrumb.service';

@Component({
  template: `
    <div class="mx-auto max-w-5xl">
      @if (!notificationMethodId()) {
        <pu-page-header
          [title]="'notificationMethod.edit.create' | transloco"
          [description]="'notificationMethod.edit.createDescription' | transloco" />
        <pu-notification-method-edit-form
          [(searchMonitors)]="searchMonitor"
          [allMonitors]="monitorsStore.entities()"
          [isMonitorsSearchPending]="monitorsStore.isPending()"
          [isSaving]="store.isPending()"
          [notificationMethod]="undefined"
          [selectedTeamId]="selectedTeamStore.selectedTeamId()"
          (discard)="leave()"
          (submitCreate)="store.create($event)" />
      } @else if (store.notificationMethod(); as notificationMethod) {
        <pu-page-header [title]="notificationMethod.name">
          <span badge hlmBadge variant="secondary">
            {{ notificationMethod.data._type | notificationSenderDataValueLabel | transloco }}
          </span>
          @if (notificationMethod.useByDefault) {
            <span badge hlmBadge variant="outline">{{ 'general.default' | transloco }}</span>
          }
        </pu-page-header>
        @if (isReadonly()) {
          <div class="mb-6" hlmAlert>
            <ng-icon name="bootstrapLock" />
            <p hlmAlertDescription>{{ 'notificationMethod.edit.memberHint' | transloco }}</p>
          </div>
        }
        <!-- A new form for every saved state, so that nothing of the old one is left -->
        @for (state of [saved()]; track state) {
          <pu-notification-method-edit-form
            [(searchMonitors)]="searchMonitor"
            [allMonitors]="monitorsStore.entities()"
            [isMonitorsSearchPending]="monitorsStore.isPending()"
            [isSaving]="store.isPending()"
            [notificationMethod]="state.notificationMethod"
            [readonly]="isReadonly()"
            [selectedTeamId]="selectedTeamStore.selectedTeamId()"
            (discard)="version.set(version() + 1)"
            (remove)="store.delete(notificationMethod)"
            (submitUpdate)="store.update($event)" />
        }
      } @else {
        <div class="grid gap-6">
          <hlm-skeleton class="h-10 w-full max-w-md" />
          <hlm-skeleton class="h-72 w-full rounded-xl" />
          <hlm-skeleton class="h-56 w-full rounded-xl" />
        </div>
      }
    </div>
  `,
  selector: 'pu-notification-method-edit-page',
  providers: [NotificationMethodEditStore, MonitorsSearchStore],
  imports: [
    TranslocoPipe,
    NgIcon,
    NotificationMethodEditForm,
    NotificationSenderDataValueLabelPipe,
    PageHeader,
    HlmAlertImports,
    HlmBadgeImports,
    HlmSkeletonImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationMethodEditPage {
  private readonly router = inject(Router);
  protected readonly selectedTeamStore = inject(SelectedTeamStore);
  protected readonly store = inject(NotificationMethodEditStore);
  protected readonly monitorsStore = inject(MonitorsSearchStore);

  readonly notificationMethodId = input<string>();

  protected readonly searchMonitor = signal('');
  protected readonly isReadonly = computed(
    () => this.selectedTeamStore.selectedTeam()?.role !== 'ADMIN',
  );
  protected readonly version = signal(0);
  protected readonly saved = computed(() => ({
    notificationMethod: this.store.notificationMethod(),
    version: this.version(),
  }));

  constructor() {
    this.store.loadById(this.notificationMethodId);
    injectBreadcrumbName(() =>
      this.notificationMethodId() ? this.store.notificationMethod()?.name : undefined,
    );

    this.monitorsStore.load(
      computed(() => ({
        teamId: this.selectedTeamStore.selectedTeamId(),
        search: this.searchMonitor(),
        page: 0,
        size: 40,
        sort: ['name_asc'],
      })),
    );
  }

  protected leave() {
    void this.router.navigate([
      '/t',
      this.selectedTeamStore.selectedTeamId(),
      'notification-methods',
    ]);
  }
}
