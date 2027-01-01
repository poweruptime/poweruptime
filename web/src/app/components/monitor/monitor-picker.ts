import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  signal,
} from '@angular/core';
import {NG_VALUE_ACCESSOR} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';

import {MonitorDataType, injectAPI} from '@app/api';
import {TagsStore} from '@app/services/tags.store';

import {PagedList, PickList, PickRow, PickerControl, injectPagedList} from '../pick-list';
import {MonitorRow, PickableMonitor} from './monitor-row';
import {Status} from './monitor-status';
import {MonitorsFilter} from './monitors-filter';

/** Chooses several monitors of a team */
@Component({
  template: `
    <pu-pick-list
      [emptyText]="'monitor.picker.empty' | transloco"
      [filtered]="isFiltered()"
      [invalid]="invalid()"
      [label]="label()"
      [list]="list"
      [readonly]="isDisabled()"
      [selected]="selected()"
      (selectedChange)="select($event)">
      <pu-monitors-filter
        [(search)]="search"
        [(selectedTags)]="tags"
        [(statuses)]="statuses"
        [(types)]="types"
        [tags]="tagsStore.entities()"
        filters />
      <ng-template [puPickRow]="list" let-monitor>
        <pu-monitor-row [monitor]="monitor" />
      </ng-template>
    </pu-pick-list>
  `,
  selector: 'pu-monitor-picker',
  host: {class: 'block min-w-0'},
  providers: [
    TagsStore,
    {provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => MonitorPicker), multi: true},
  ],
  imports: [TranslocoPipe, MonitorRow, MonitorsFilter, PickList, PickRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorPicker extends PickerControl<PickableMonitor> {
  private readonly api = injectAPI();
  protected readonly tagsStore = inject(TagsStore);

  readonly teamId = input.required<string | undefined>();
  readonly label = input.required<string>();
  readonly invalid = input(false, {transform: booleanAttribute});

  protected readonly search = signal<string | null>('');
  protected readonly statuses = signal<Status[] | null>([]);
  protected readonly types = signal<MonitorDataType[] | null>([]);
  protected readonly tags = signal<string[] | null>([]);
  protected readonly isFiltered = computed(
    () =>
      !!this.search()?.trim() ||
      [this.statuses(), this.types(), this.tags()].some((it) => !!it?.length),
  );

  private readonly query = computed(() => {
    const teamId = this.teamId();
    if (!teamId || this.isDisabled()) return undefined;
    return {
      teamId,
      name: this.search()?.trim() || undefined,
      statuses: this.statuses() ?? [],
      types: this.types() ?? [],
      tags: this.tags() ?? [],
      sort: ['name_asc'],
    };
  });
  protected readonly list: PagedList<PickableMonitor> = injectPagedList(this.query, (query) =>
    this.api.get('/v1/monitor', {params: {query}}),
  );

  constructor() {
    super();
    this.tagsStore.load(computed(() => ({teamId: this.teamId(), size: 100})));
  }

  protected override toValue({id, name, type, status}: PickableMonitor) {
    return {id, name, type, status};
  }
}
