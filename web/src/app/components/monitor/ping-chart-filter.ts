import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmDatePickerImports} from '@spartan-ng/helm/date-picker';
import {HlmEmptyImports} from '@spartan-ng/helm/empty';
import {HlmSelectImports} from '@spartan-ng/helm/select';
import {format} from 'date-fns';
import {linkedQueryParam, paramToNumber} from 'ngxtension/linked-query-param';

import {injectDateRangeValidator} from '@app/form';
import {CheckResultsPingStore} from '@app/services';
import {dateToDateTime, toBackendDate} from '@app/services/util';

import {ChartPlaceholder} from '../chart-placeholder.component';
import {TableFilter} from '../table-filter';
import {PingChart} from './ping-chart';

@Component({
  template: `
    <div class="flex flex-col gap-2">
      <pu-table-filter [key]="tableKey">
        <hlm-select class="inline-block" [(value)]="precision">
          <hlm-select-trigger>
            <hlm-select-value class="min-w-38" [placeholder]="'Grouped time range' | transloco" />
          </hlm-select-trigger>
          <hlm-select-content *hlmSelectPortal>
            <hlm-select-group>
              <hlm-select-label>{{ 'Grouped time range' | transloco }}</hlm-select-label>
              <hlm-select-item [value]="2">
                {{ 'general.xMinutes' | transloco: {value: 2} }}
              </hlm-select-item>
              <hlm-select-item [value]="5">
                {{ 'general.xMinutes' | transloco: {value: 5} }}
              </hlm-select-item>
              <hlm-select-item [value]="15">
                {{ 'general.xMinutes' | transloco: {value: 15} }}
              </hlm-select-item>
              <hlm-select-item [value]="30">
                {{ 'general.xMinutes' | transloco: {value: 30} }}
              </hlm-select-item>
              <hlm-select-item [value]="60">
                {{ 'general.xMinutes' | transloco: {value: 60} }}
              </hlm-select-item>
              <hlm-select-item [value]="180">
                {{ 'general.xHours' | transloco: {value: 3} }}
              </hlm-select-item>
              <hlm-select-item [value]="360">
                {{ 'general.xHours' | transloco: {value: 6} }}
              </hlm-select-item>
            </hlm-select-group>
          </hlm-select-content>
        </hlm-select>

        <hlm-date-range-picker
          class="max-w-52"
          [maxDate]="max"
          [autoCloseOnEndSelection]="true"
          [formatDates]="formatDates"
          [date]="startDate() && endDate() ? [startDate()!, endDate()!] : undefined"
          (dateChange)="start.set(toBackendDate($event![0]!)); end.set(toBackendDate($event![1]!))">
          <hlm-date-picker-trigger>
            {{ 'general.startEnd' | transloco }}
          </hlm-date-picker-trigger>
        </hlm-date-range-picker>
      </pu-table-filter>

      @if (checkResultsPingStore.isFulfilled()) {
        @if (pingChartEmpty()) {
          <div hlmEmpty>
            <div hlmEmptyHeader>
              <div hlmEmptyMedia variant="icon">
                <ng-icon class="text-[length:--spacing(6)]" name="lucideCircleQuestionMark" />
              </div>
              <div hlmEmptyTitle>{{ 'monitor.details.pingChart.empty.title' | transloco }}</div>
              <div hlmEmptyDescription>
                {{ 'monitor.details.pingChart.empty.description' | transloco }}
              </div>
            </div>
          </div>
        } @else {
          <pu-ping-chart [chart]="checkResultsPingStore.data()!" />
        }
      } @else if (checkResultsPingStore.error()) {
        @if (validDateRange()) {
          <div hlmEmpty>
            <div hlmEmptyHeader>
              <div hlmEmptyMedia variant="icon">
                <ng-icon class="text-[length:--spacing(6)]" name="lucideCalendarX2" />
              </div>
              <div hlmEmptyTitle>
                {{ 'monitor.details.pingChart.exceedsMaxWindow' | transloco }}
              </div>
            </div>
          </div>
        }
      } @else {
        <pu-chart-placeholder class="w-full" style="height: 24rem" />
      }
    </div>
  `,
  selector: 'pu-ping-chart-filter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [CheckResultsPingStore],
  imports: [
    TableFilter,
    PingChart,
    ChartPlaceholder,
    TranslocoPipe,
    HlmSelectImports,
    HlmDatePickerImports,
    NgIcon,
    HlmEmptyImports,
  ],
})
export class PingChartFilter {
  protected readonly tableKey = 'ping';

  protected readonly max = new Date();
  protected readonly toBackendDate = toBackendDate;
  protected readonly formatDates = (dates: [Date | null, Date | null]) =>
    dates
      .filter((it) => !!it)
      .map((it) => format(it, 'dd.M.yyyy'))
      .reduce((prev, curr, index) => `${prev}${index == 1 ? ' - ' : ''}${curr}`, '');

  protected readonly checkResultsPingStore = inject(CheckResultsPingStore);

  readonly monitorId = input.required<string>();

  protected readonly precision = linkedQueryParam('ping.filter.precision', {
    parse: paramToNumber({
      defaultValue: 15,
    }),
    stringify: (value) => (value === 15 ? null : value),
  });
  protected readonly start = linkedQueryParam('ping.filter.start', {
    parse: (it) => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      return it ?? toBackendDate(yesterday);
    },
    stringify: (value) => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      return value === toBackendDate(yesterday) ? null : value;
    },
  });
  protected readonly end = linkedQueryParam('ping.filter.end', {
    parse: (it) => it ?? toBackendDate(new Date()),
    stringify: (value) => (value === toBackendDate(new Date()) ? null : value),
  });

  protected readonly startDate = computed(() =>
    this.start() ? new Date(this.start()!) : undefined,
  );
  protected readonly endDate = computed(() => (this.end() ? new Date(this.end()!) : undefined));

  protected readonly pingChartEmpty = computed(() =>
    this.checkResultsPingStore.data()?.data?.every((it) => (it.value ?? null) === null),
  );

  protected readonly validDateRange = injectDateRangeValidator(31, this.start, this.end);

  constructor() {
    this.checkResultsPingStore.load(
      computed(() => {
        const start = this.start();
        const end = this.end();
        const now = new Date();
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const hasSelectedYesterday = start === toBackendDate(yesterday);
        const hasSelectedToday = end === toBackendDate(now);
        return {
          monitorId: this.monitorId(),
          precision: this.precision(),
          start: dateToDateTime(
            start,
            hasSelectedYesterday ? yesterday.getHours() : 0,
            hasSelectedYesterday ? yesterday.getMinutes() : 0,
            hasSelectedYesterday ? yesterday.getHours() : 0,
            0,
          ),
          end: dateToDateTime(
            end,
            hasSelectedToday ? now.getHours() : 0,
            hasSelectedToday ? now.getMinutes() : 0,
            hasSelectedToday ? now.getSeconds() : 0,
            0,
          ),
        };
      }),
    );
  }
}
