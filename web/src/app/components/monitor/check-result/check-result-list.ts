import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmLabelImports} from '@spartan-ng/helm/label';
import {HlmSelectImports} from '@spartan-ng/helm/select';
import {injectQueryParams} from 'ngxtension/inject-query-params';
import {linkedQueryParam, paramToBoolean} from 'ngxtension/linked-query-param';

import {BackendType} from '@app/api';
import {CheckResultsStore} from '@app/services';
import {dateToDateTime, toBackendDate, toBackendDateTime} from '@app/services/util';
import {arrayToParam, injectLabel, paramToArray} from '@app/util';

import {DateRangeInput} from '../../date-range-input';
import {FilterBar, hasActiveFilters} from '../../filter-bar';
import {StatusFilter} from '../status-filter';
import {CheckResultTable} from './check-result-table';
import {CheckResultsEmpty} from './check-results-empty';

@Component({
  template: `
    @if (checkResultsStore.isEmpty() && !hasActiveFilters()) {
      <pu-check-results-empty />
    } @else {
      <div class="grid grid-cols-1 gap-4">
        <pu-filter-bar [prefix]="filterPrefix">
          <pu-status-filter [(value)]="statuses" />

          <label class="sr-only" hlmLabel for="checksShow">
            {{ 'checkResult.list.show' | transloco }}
          </label>
          <hlm-select
            class="max-sm:flex-1"
            [(value)]="showDuplicates"
            [itemToString]="duplicatesLabel()">
            <hlm-select-trigger class="max-sm:w-full sm:min-w-40" buttonId="checksShow">
              <hlm-select-value />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-group>
                <hlm-select-item [value]="false">{{ duplicatesLabel()(false) }}</hlm-select-item>
                <hlm-select-item [value]="true">{{ duplicatesLabel()(true) }}</hlm-select-item>
              </hlm-select-group>
            </hlm-select-content>
          </hlm-select>

          <label class="sr-only" hlmLabel for="checksNotified">
            {{ 'general.notifications' | transloco }}
          </label>
          <hlm-select
            class="max-sm:flex-1"
            [value]="hasNotification() ?? 'any'"
            [itemToString]="notificationLabel()"
            (valueChange)="hasNotification.set($event === 'any' ? null : ($event ?? null))">
            <hlm-select-trigger class="max-sm:w-full sm:min-w-40" buttonId="checksNotified">
              <hlm-select-value />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-group>
                <!-- The keyboard can not select null -->
                <hlm-select-item value="any">{{ notificationLabel()('any') }}</hlm-select-item>
                <hlm-select-item [value]="true">{{ notificationLabel()(true) }}</hlm-select-item>
                <hlm-select-item [value]="false">{{ notificationLabel()(false) }}</hlm-select-item>
              </hlm-select-group>
            </hlm-select-content>
          </hlm-select>

          <pu-date-range-input [(start)]="start" [(end)]="end" />
        </pu-filter-bar>

        <pu-check-result-table
          [filtered]="statuses().length > 0 || hasNotification() !== null || !!start() || !!end()"
          [monitorId]="monitorId()" />
      </div>
    }
  `,
  selector: 'pu-check-result-list',
  providers: [CheckResultsStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CheckResultTable,
    CheckResultsEmpty,
    DateRangeInput,
    FilterBar,
    StatusFilter,
    TranslocoPipe,
    HlmLabelImports,
    HlmSelectImports,
  ],
})
export class CheckResultList {
  protected readonly filterPrefix = 'checks.filter.';

  readonly checkResultsStore = inject(CheckResultsStore);

  readonly monitorId = input<string>();
  readonly teamId = input<string>();

  readonly showDuplicates = linkedQueryParam('checks.filter.showDuplicates', {
    parse: paramToBoolean({defaultValue: false}),
    stringify: (it) => (it === true ? 'true' : null),
  });

  hasNotification = linkedQueryParam('checks.filter.hasNotification', {
    parse: paramToBoolean(),
  });

  statuses = linkedQueryParam('checks.filter.status', {
    parse: paramToArray<BackendType['CheckResultResponse']['status']>(),
    stringify: arrayToParam(),
  });

  protected readonly start = linkedQueryParam('checks.filter.start', {
    parse: (it) => (it ? toBackendDate(it) : undefined),
    stringify: (it) => (it ? toBackendDate(it) : undefined),
  });
  protected readonly end = linkedQueryParam('checks.filter.end', {
    parse: (it) => (it ? toBackendDate(it) : undefined),
    stringify: (it) => (it ? toBackendDate(it) : undefined),
  });

  protected readonly hasActiveFilters = injectQueryParams(hasActiveFilters(this.filterPrefix));

  protected readonly duplicatesLabel = injectLabel((showDuplicates: boolean | null) =>
    showDuplicates ? 'checkResult.list.allChecks' : 'checkResult.list.onlyChanges',
  );
  protected readonly notificationLabel = injectLabel((hasNotification: boolean | 'any' | null) =>
    hasNotification === null || hasNotification === 'any'
      ? 'checkResult.list.anyNotification'
      : hasNotification
        ? 'checkResult.list.withNotification'
        : 'checkResult.list.withoutNotification',
  );

  constructor() {
    this.checkResultsStore.setShowDuplicates(this.showDuplicates);

    this.checkResultsStore.load(
      computed(() => {
        const start = this.start();
        const end = this.end();
        return {
          teamId: this.teamId(),
          monitorId: this.monitorId(),
          statuses: this.statuses(),
          hasNotification: this.hasNotification() ?? undefined,
          onlyChanges: !this.checkResultsStore.showDuplicates(),
          start: start ? toBackendDateTime(dateToDateTime(start)) : undefined,
          end: end ? toBackendDateTime(dateToDateTime(end)) : undefined,
          ...this.checkResultsStore.pageable(),
        };
      }),
    );
  }
}
