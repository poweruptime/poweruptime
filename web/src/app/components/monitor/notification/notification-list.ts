import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';

import {injectQueryParams} from 'ngxtension/inject-query-params';
import {linkedQueryParam} from 'ngxtension/linked-query-param';

import {BackendType} from '@app/api';
import {NotificationsStore} from '@app/services';
import {dateToDateTime, toBackendDate, toBackendDateTime} from '@app/services/util';
import {arrayToParam, paramToArray} from '@app/util';

import {DateRangeInput} from '../../date-range-input';
import {FilterBar, hasActiveFilters} from '../../filter-bar';
import {StatusFilter} from '../status-filter';
import {NotificationTable} from './notification-table';
import {NotificationsEmpty} from './notifications-empty';

@Component({
  template: `
    @if (notificationsStore.isEmpty() && !hasActiveFilters()) {
      <pu-notifications-empty />
    } @else {
      <div class="grid grid-cols-1 gap-4">
        <pu-filter-bar [prefix]="filterPrefix">
          <pu-status-filter [(value)]="statuses" [options]="['UP', 'DOWN']" />
          <pu-date-range-input [(start)]="start" [(end)]="end" />
        </pu-filter-bar>
        <pu-notification-table [monitorId]="monitorId()" />
      </div>
    }
  `,
  selector: 'pu-notification-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [NotificationsStore],
  imports: [DateRangeInput, FilterBar, NotificationTable, NotificationsEmpty, StatusFilter],
})
export class NotificationList {
  protected readonly filterPrefix = 'notifi.filter.';

  readonly notificationsStore = inject(NotificationsStore);

  readonly monitorId = input<string>();
  readonly teamId = input<string>();

  statuses = linkedQueryParam('notifi.filter.status', {
    parse: paramToArray<BackendType['NotificationResponse']['status']>(),
    stringify: arrayToParam(),
  });

  start = linkedQueryParam('notifi.filter.start', {
    parse: (it) => (it ? toBackendDate(it) : undefined),
    stringify: (it) => (it ? toBackendDate(it) : undefined),
  });
  end = linkedQueryParam('notifi.filter.end', {
    parse: (it) => (it ? toBackendDate(it) : undefined),
    stringify: (it) => (it ? toBackendDate(it) : undefined),
  });

  protected readonly hasActiveFilters = injectQueryParams(hasActiveFilters(this.filterPrefix));

  constructor() {
    this.notificationsStore.load(
      computed(() => {
        const start = this.start();
        const end = this.end();

        return {
          teamId: this.teamId(),
          monitorId: this.monitorId(),
          statuses: this.statuses(),
          start: start ? toBackendDateTime(dateToDateTime(start)) : undefined,
          end: end ? toBackendDateTime(dateToDateTime(end)) : undefined,
          ...this.notificationsStore.pageable(),
        };
      }),
    );
  }
}
