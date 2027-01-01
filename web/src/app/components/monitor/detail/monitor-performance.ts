import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmCardImports} from '@spartan-ng/helm/card';
import {HlmEmptyImports} from '@spartan-ng/helm/empty';
import {HlmLabelImports} from '@spartan-ng/helm/label';
import {HlmSelectImports} from '@spartan-ng/helm/select';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';
import {HlmToggleGroupImports} from '@spartan-ng/helm/toggle-group';
import {addDays, endOfDay, isToday, parseISO, startOfDay} from 'date-fns';
import {linkedQueryParam, paramToNumber} from 'ngxtension/linked-query-param';

import {BackendType} from '@app/api';
import {DurationPipe, RelativeTimeWithTooltip} from '@app/pipes';
import {CheckResultsPingStore, StatusChangesStore} from '@app/services';
import {toBackendDateTime} from '@app/services/util';

import {ChartPlaceholder} from '../../chart-placeholder.component';
import {DateRangeInput} from '../../date-range-input';
import {PingChart} from '../ping-chart';
import {PingTrend} from '../ping-trend';
import {Stat} from '../stat';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

const RANGES = [
  {value: 'hour', hours: 1, label: 'monitor.details.range.hour', uptime: 'oneHour'},
  {value: '6hours', hours: 6, label: 'monitor.details.range.sixHours', uptime: 'sixHours'},
  {value: 'day', hours: 24, label: 'monitor.details.range.day', uptime: 'oneDay'},
  {value: 'week', hours: 24 * 7, label: 'monitor.details.range.week', uptime: 'oneWeek'},
  {value: 'month', hours: 24 * 31, label: 'monitor.details.range.month', uptime: 'oneMonth'},
] as const;

/** Minutes that one point of the chart stands for */
const PRECISIONS = [2, 5, 15, 30, 60, 180, 360];
const MIN_POINTS = 4;
const MAX_POINTS = 150;

/** One range for the numbers and the ping chart */
@Component({
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <hlm-toggle-group
        [attr.aria-label]="'monitor.details.range.label' | transloco"
        [value]="customRange() ? null : range().value"
        (valueChange)="selectRange($any($event))"
        nullable="false"
        type="single"
        variant="outline">
        @for (it of ranges; track it.value) {
          <button
            class="data-[state=on]:bg-accent px-3"
            [value]="it.value"
            hlmToggleGroupItem
            type="button">
            {{ it.label | transloco }}
          </button>
        }
      </hlm-toggle-group>

      <pu-date-range-input class="ms-auto" [(start)]="start" [(end)]="end" align="end" />
    </div>

    <section class="p-0" hlmCard>
      <div class="bg-border grid grid-cols-2 gap-px @2xl:grid-cols-4">
        <pu-stat [label]="'monitor.details.uptime' | transloco">
          @if (uptime(); as uptime) {
            {{ uptime }}
          } @else {
            –
          }
        </pu-stat>

        <pu-stat [label]="'monitor.details.averagePing' | transloco">
          @if (checkResultsPingStore.isPending()) {
            <hlm-skeleton class="inline-block h-6 w-20" />
          } @else if (averagePing() !== undefined) {
            {{ averagePing() }} ms
          } @else {
            –
          }
          <pu-ping-trend [percentage]="ping()?.trendPercentage" hint />
        </pu-stat>

        <pu-stat [label]="'monitor.details.outages' | transloco">
          @let _outages = outages();
          @if (statusChangesStore.isPending()) {
            <hlm-skeleton class="inline-block h-6 w-10" />
          } @else if (statusChangesStore.isUnavailable()) {
            –
          } @else {
            {{ _outages.count }}{{ _outages.complete ? '' : '+' }}
          }
          <span hint>
            @if (_outages.count > 0 && _outages.complete) {
              {{
                'monitor.details.totalDowntime'
                  | transloco: {duration: _outages.duration | duration}
              }}
            }
          </span>
        </pu-stat>

        <pu-stat [label]="'monitor.details.lastCheck' | transloco">
          @if (lastCheck(); as lastCheck) {
            <pu-relative-time [value]="lastCheck.createdAt" format="yyyy.MM.dd HH:mm:ss" />
          } @else {
            –
          }
          <span hint>{{ lastCheck()?.title }}</span>
        </pu-stat>
      </div>
    </section>

    <section hlmCard>
      <div class="flex flex-wrap items-center justify-between gap-2" hlmCardContent>
        <h2 class="text-base font-semibold">{{ 'monitor.details.responseTime' | transloco }}</h2>

        <label class="sr-only" hlmLabel for="pingPrecision">
          {{ 'monitor.details.precision' | transloco }}
        </label>
        <hlm-select
          [value]="precision() ?? 'auto'"
          [itemToString]="precisionLabel"
          (valueChange)="precision.set($event === 'auto' ? null : ($event ?? null))">
          <hlm-select-trigger buttonId="pingPrecision" size="sm">
            <hlm-select-value />
          </hlm-select-trigger>
          <hlm-select-content *hlmSelectPortal>
            <hlm-select-group>
              <hlm-select-label>{{ 'monitor.details.precision' | transloco }}</hlm-select-label>
              <!-- The keyboard can not select null -->
              <hlm-select-item value="auto">
                {{ 'monitor.details.automatic' | transloco }}
              </hlm-select-item>
              @for (it of precisions(); track it) {
                <hlm-select-item [value]="it">{{ precisionLabel(it) }}</hlm-select-item>
              }
            </hlm-select-group>
          </hlm-select-content>
        </hlm-select>
      </div>

      <div hlmCardContent>
        @if (checkResultsPingStore.isFulfilled()) {
          @if (pingChartEmpty()) {
            <div class="py-6" hlmEmpty>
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
            <pu-ping-chart [chart]="checkResultsPingStore.data()!" [height]="280" />
          }
        } @else if (checkResultsPingStore.error()) {
          <div class="py-6" hlmEmpty>
            <div hlmEmptyHeader>
              <div hlmEmptyMedia variant="icon">
                <ng-icon class="text-[length:--spacing(6)]" name="lucideCalendarX2" />
              </div>
              <div hlmEmptyTitle>
                {{
                  (exceedsMonth() ? 'monitor.details.pingChart.exceedsMaxWindow' : 'general.error')
                    | transloco
                }}
              </div>
            </div>
          </div>
        } @else {
          <pu-chart-placeholder class="w-full" style="height: 280px" />
        }
      </div>
    </section>
  `,
  selector: 'pu-monitor-performance',
  host: {class: 'grid grid-cols-1 gap-4'},
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [CheckResultsPingStore],
  imports: [
    ChartPlaceholder,
    DateRangeInput,
    DurationPipe,
    PingChart,
    PingTrend,
    RelativeTimeWithTooltip,
    Stat,
    NgIcon,
    TranslocoPipe,
    HlmCardImports,
    HlmEmptyImports,
    HlmLabelImports,
    HlmSelectImports,
    HlmSkeletonImports,
    HlmToggleGroupImports,
  ],
})
export class MonitorPerformance {
  protected readonly checkResultsPingStore = inject(CheckResultsPingStore);
  protected readonly statusChangesStore = inject(StatusChangesStore);

  readonly monitorId = input.required<string>();
  readonly statistics = input<BackendType['PublicMonitorStatistics']>();
  readonly lastCheck = input<BackendType['CheckResultResponse']>();

  protected readonly ranges = RANGES;

  private readonly rangeParam = linkedQueryParam('ping.range', {
    stringify: (value: string | null) => (value === 'day' ? null : value),
  });
  protected readonly start = linkedQueryParam('ping.filter.start');
  protected readonly end = linkedQueryParam('ping.filter.end');
  protected readonly precision = linkedQueryParam('ping.filter.precision', {
    parse: paramToNumber(),
  });

  protected readonly range = computed(
    () => RANGES.find((it) => it.value === this.rangeParam()) ?? RANGES[2],
  );

  /** Days that were picked in the calendar, they win over the range */
  protected readonly customRange = computed(() => {
    const start = this.start();
    const end = this.end();
    if (!start && !end) {
      return undefined;
    }
    const last = end ? parseISO(end) : new Date();
    return {
      start: startOfDay(start ? parseISO(start) : last),
      end: isToday(last) ? new Date() : endOfDay(last),
    };
  });

  protected readonly window = computed(() => {
    const end = new Date();
    return (
      this.customRange() ?? {start: new Date(end.getTime() - this.range().hours * HOUR_MS), end}
    );
  });
  private readonly minutes = computed(
    () => (this.window().end.getTime() - this.window().start.getTime()) / MINUTE_MS,
  );
  protected readonly exceedsMonth = computed(
    () => this.window().end > addDays(this.window().start, 31),
  );

  protected readonly precisions = computed(() =>
    PRECISIONS.filter((it) => it === PRECISIONS[0] || it * MIN_POINTS <= this.minutes()),
  );
  protected readonly effectivePrecision = computed(() => {
    const selected = this.precision();
    return selected && this.precisions().includes(selected)
      ? selected
      : (PRECISIONS.find((it) => this.minutes() / it <= MAX_POINTS) ?? PRECISIONS.at(-1)!);
  });
  protected readonly precisionLabel = (minutes: number | 'auto' | null) =>
    new DurationPipe().transform(
      (typeof minutes === 'number' ? minutes : this.effectivePrecision()) * MINUTE_MS,
    );

  protected readonly uptime = computed(() =>
    this.customRange() ? undefined : this.statistics()?.uptime[this.range().uptime],
  );
  /** The backend only knows the trend of ranges up to one day */
  protected readonly ping = computed(() => {
    const {uptime} = this.range();
    return this.customRange() || uptime === 'oneWeek' || uptime === 'oneMonth'
      ? undefined
      : this.statistics()?.ping[uptime];
  });
  protected readonly averagePing = computed(() => {
    // After an error the store still has the data of the previous range
    const timeline = this.checkResultsPingStore.isFulfilled()
      ? this.checkResultsPingStore.data()
      : undefined;
    return this.ping()?.averagePingMs ?? timeline?.averagePingMs ?? undefined;
  });

  protected readonly outages = computed(() => {
    // The statuses are reloaded every minute, a range that ends now moves on with them
    const start = this.customRange()?.start.getTime() ?? Date.now() - this.range().hours * HOUR_MS;
    // A range that ends now includes an outage that began after the page was opened
    const end = this.customRange()?.end.getTime() ?? Infinity;
    const outages = this.statusChangesStore
      .outages()
      .filter((it) => it.start <= end && (it.end ?? Infinity) >= start);
    return {
      count: outages.length,
      complete: this.statusChangesStore.completeSince() <= start,
      duration: outages.reduce(
        (sum, it) =>
          sum + Math.min(it.end ?? Date.now(), end, Date.now()) - Math.max(it.start, start),
        0,
      ),
    };
  });

  protected readonly pingChartEmpty = computed(() =>
    this.checkResultsPingStore.data()?.data.every((it) => (it.value ?? null) === null),
  );

  constructor() {
    this.checkResultsPingStore.load(
      computed(() => ({
        monitorId: this.monitorId(),
        precision: this.effectivePrecision(),
        start: toBackendDateTime(this.window().start),
        end: toBackendDateTime(this.window().end),
      })),
    );
  }

  protected selectRange(range: string) {
    this.rangeParam.set(range);
    this.start.set(null);
    this.end.set(null);
  }
}
