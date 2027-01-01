import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import {Router} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmAlertImports} from '@spartan-ng/helm/alert';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';

import {MonitorEditForm} from '@app/components/monitor';
import {PageHeader} from '@app/components/settings';
import {
  DefaultSelectedNotificationMethodsStore,
  MonitorActionStore,
  MonitorDetailStore,
  MonitorEditStore,
  NotificationMethodsStore,
  SelectedTeamStore,
  TagsStore,
} from '@app/services';

/** Creates a monitor, or changes the one of the page around it */
@Component({
  template: `
    @if (isEditing()) {
      @if (monitorId()) {
        @if (isReadonly()) {
          <div class="mb-6" hlmAlert>
            <ng-icon name="bootstrapLock" />
            <p hlmAlertDescription>{{ 'monitor.edit.memberHint' | transloco }}</p>
          </div>
        }
        <!-- A new form for another monitor and for every saved or discarded change -->
        @for (state of [formState()]; track state) {
          <pu-monitor-edit-form
            [(searchNotificationMethod)]="searchNotificationMethod"
            [(searchTag)]="searchTag"
            [allNotificationMethods]="notificationMethodsStore.entities()"
            [allTags]="tagsStore.entities()"
            [defaultNotificationMethods]="[]"
            [isNotificationMethodsSearchPending]="notificationMethodsStore.isPending()"
            [isSaving]="monitorEditStore.isPending()"
            [isTagsSearchPending]="tagsStore.isPending()"
            [monitor]="monitorDetailStore.monitor()"
            [readonly]="isReadonly()"
            [selectedTeamId]="selectedTeamStore.selectedTeamId()"
            (discard)="renew()"
            (remove)="monitorActionStore.delete(state.monitorId!)"
            (submitUpdate)="monitorEditStore.update({body: $event, onSuccess: renew})" />
        }
      } @else {
        <div class="grid gap-6">
          <hlm-skeleton class="h-56 w-full rounded-xl" />
          <hlm-skeleton class="h-56 w-full rounded-xl" />
        </div>
      }
    } @else {
      <div class="mx-auto max-w-5xl">
        <pu-page-header
          [title]="'monitor.edit.create' | transloco"
          [description]="'monitor.edit.createDescription' | transloco" />
        <pu-monitor-edit-form
          [(searchNotificationMethod)]="searchNotificationMethod"
          [(searchTag)]="searchTag"
          [allNotificationMethods]="notificationMethodsStore.entities()"
          [allTags]="tagsStore.entities()"
          [defaultNotificationMethods]="defaultNotificationMethodsStore.entities()"
          [isNotificationMethodsSearchPending]="notificationMethodsStore.isPending()"
          [isSaving]="monitorEditStore.isPending()"
          [isTagsSearchPending]="tagsStore.isPending()"
          [monitor]="undefined"
          [selectedTeamId]="selectedTeamStore.selectedTeamId()"
          (discard)="leave()"
          (submitCreate)="monitorEditStore.create($event)" />
      </div>
    }
  `,
  selector: 'pu-monitor-edit-page',
  providers: [
    MonitorActionStore,
    MonitorEditStore,
    NotificationMethodsStore,
    DefaultSelectedNotificationMethodsStore,
    TagsStore,
  ],
  imports: [
    TranslocoPipe,
    NgIcon,
    MonitorEditForm,
    PageHeader,
    HlmAlertImports,
    HlmSkeletonImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorEditPage {
  private readonly router = inject(Router);
  protected readonly selectedTeamStore = inject(SelectedTeamStore);
  protected readonly monitorActionStore = inject(MonitorActionStore);
  protected readonly monitorEditStore = inject(MonitorEditStore);
  protected readonly monitorDetailStore = inject(MonitorDetailStore);
  protected readonly notificationMethodsStore = inject(NotificationMethodsStore);
  protected readonly defaultNotificationMethodsStore = inject(
    DefaultSelectedNotificationMethodsStore,
  );
  protected readonly tagsStore = inject(TagsStore);

  readonly isEditing = input(false, {transform: booleanAttribute});

  protected readonly searchNotificationMethod = signal('');
  protected readonly searchTag = signal('');

  protected readonly monitorId = computed(() => this.monitorDetailStore.monitor()?.id);
  protected readonly isReadonly = computed(
    () => this.selectedTeamStore.selectedTeam()?.role !== 'ADMIN',
  );
  private readonly version = signal(0);
  protected readonly formState = computed(() => ({
    monitorId: this.monitorId(),
    version: this.version(),
  }));

  constructor() {
    this.defaultNotificationMethodsStore.load(
      computed(() => ({
        teamId: this.selectedTeamStore.selectedTeamId(),
        page: 0,
        size: 200,
        sort: ['name_asc'],
        useByDefault: true,
      })),
    );

    this.notificationMethodsStore.load(
      computed(() => ({
        teamId: this.selectedTeamStore.selectedTeamId(),
        search: this.searchNotificationMethod(),
        page: 0,
        size: 40,
        sort: ['name_asc'],
      })),
    );

    this.tagsStore.load(
      computed(() => ({
        teamId: this.selectedTeamStore.selectedTeamId(),
        name: this.searchTag(),
      })),
    );
  }

  protected readonly renew = () => this.version.update((it) => it + 1);

  protected leave() {
    void this.router.navigate(['/t', this.selectedTeamStore.selectedTeamId(), 'm']);
  }
}
