import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {linkedQueryParam} from 'ngxtension/linked-query-param';

import {LastCheckResultsStore, MonitorsStore} from '@app/services';

import {BackendType, MonitorDataType} from '../../api';
import {arrayToParam, paramToArray} from '../../util';
import {MonitorTable} from './monitor-table';
import {MonitorsFilter} from './monitors-filter';

@Component({
  template: `
    <div class="grid grid-cols-1 gap-4">
      <h2 class="text-xl">{{ 'general.monitors' | transloco }}</h2>
      <pu-monitors-filter
        [(search)]="searchFilter"
        [(selectedTags)]="tagsFilter"
        [(statuses)]="statusesFilter"
        [(types)]="typesFilter"
        [dashboard]="dashboard()"
        [tags]="tags()" />

      <pu-monitor-table [teamId]="teamId()" />
    </div>
  `,
  selector: 'pu-monitor-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MonitorTable, MonitorsFilter, TranslocoPipe],
})
export class MonitorList {
  readonly monitorsStore = inject(MonitorsStore);
  protected readonly checkResultsStore = inject(LastCheckResultsStore);

  readonly teamId = input<string>();
  readonly dashboard = input<BackendType['MonitorDashboardResponse']>();

  readonly tags = input<BackendType['TagDto'][]>([]);

  protected searchFilter = linkedQueryParam('filter.name', {
    stringify: (value) => (value.length > 0 ? value : null),
  });
  protected statusesFilter = linkedQueryParam('filter.status', {
    parse: paramToArray<BackendType['MonitorResponse']['status']>(),
    stringify: arrayToParam(),
  });
  protected typesFilter = linkedQueryParam('filter.type', {
    parse: paramToArray<MonitorDataType>(),
    stringify: arrayToParam(),
  });
  protected tagsFilter = linkedQueryParam('filter.tag', {
    parse: paramToArray<string>(),
    stringify: arrayToParam(),
  });

  constructor() {
    this.monitorsStore.load(
      computed(() => ({
        ...this.monitorsStore.pageable(),
        teamId: this.teamId(),
        search: this.searchFilter() ?? undefined,
        statuses: this.statusesFilter() ?? undefined,
        types: this.typesFilter() ?? undefined,
        tags: this.tagsFilter() ?? undefined,
        sort: ['status_asc', 'name_asc'],
      })),
    );

    this.checkResultsStore.watch(computed(() => this.monitorsStore.entities().map((it) => it.id)));
  }
}
