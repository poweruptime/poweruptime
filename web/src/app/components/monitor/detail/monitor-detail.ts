import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';
import {RouterLink} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmAlertImports} from '@spartan-ng/helm/alert';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmCardImports} from '@spartan-ng/helm/card';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';

import {Heatmap} from '@app/components';
import {InfiniteUptimeTimeline} from '@app/components/monitor';
import {DurationPipe} from '@app/pipes';
import {
  InfiniteCheckResultsStore,
  MonitorDetailStore,
  MonitorDetailsYearlyUptimeStore,
  StatusChangesStore,
} from '@app/services';

import {MonitorInfo} from './monitor-info';
import {MonitorOutages} from './monitor-outages';
import {MonitorPerformance} from './monitor-performance';

@Component({
  template: `
    @let monitor = monitorDetailStore.monitor();

    @if (currentOutage(); as outage) {
      <div class="pe-24!" hlmAlert variant="destructive">
        <ng-icon name="lucideCircleAlert" />
        <h2 hlmAlertTitle>
          {{ 'monitor.details.downFor' | transloco: {duration: outage.duration | duration} }}
        </h2>
        <p class="text-foreground! break-words" hlmAlertDescription>
          {{ outage.title }}
          @if (outage.message && outage.message !== outage.title) {
            – {{ outage.message }}
          }
        </p>
        <a
          [routerLink]="'c/' + outage.id + '/logs'"
          hlmAlertAction
          hlmBtn
          size="sm"
          variant="outline">
          {{ 'general.open' | transloco }}
        </a>
      </div>
    }

    <pu-monitor-performance
      [lastCheck]="infiniteCheckResultsStore.entities()[0]"
      [monitorId]="monitorId()"
      [statistics]="monitor?.statistics" />

    <section class="gap-3 pb-3" hlmCard>
      <div hlmCardHeader>
        <h2 class="text-base font-semibold" hlmCardTitle>
          {{ 'monitor.details.latestChecks' | transloco }}
        </h2>
      </div>
      <div hlmCardContent>
        <pu-infinite-uptime-timeline
          [isPending]="infiniteCheckResultsStore.isInfinitePending()"
          [checkResults]="infiniteCheckResultsStore.entities()"
          (nextPage)="infiniteCheckResultsStore.nextPage(monitorId())"
          link />
      </div>
    </section>

    <div class="grid grid-cols-1 gap-4 @3xl:grid-cols-2">
      <pu-monitor-outages />
      @if (monitor) {
        <pu-monitor-info [monitor]="monitor" />
      } @else {
        <hlm-skeleton class="h-48 w-full" />
      }
    </div>

    @defer (on idle) {
      @if (monitorDetailYearlyUptimeStore.isPending()) {
        <hlm-skeleton class="h-60 w-full" />
      } @else {
        <section hlmCard>
          <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2" hlmCardContent>
            <h2 class="text-base font-semibold">{{ 'monitor.details.dailyUptime' | transloco }}</h2>
            @if (monitor?.statistics?.uptime; as uptime) {
              <dl
                class="[&_dt]:text-muted-foreground flex flex-wrap gap-x-5 gap-y-1 tabular-nums [&_dd]:font-medium [&>div]:flex [&>div]:gap-1.5">
                <div>
                  <dt>{{ 'monitor.details.range.threeMonths' | transloco }}</dt>
                  <dd>{{ uptime.threeMonths }}</dd>
                </div>
                <div>
                  <dt>{{ 'monitor.details.range.sixMonths' | transloco }}</dt>
                  <dd>{{ uptime.sixMonths }}</dd>
                </div>
                <div>
                  <dt>{{ 'monitor.details.range.year' | transloco }}</dt>
                  <dd>{{ uptime.oneYear }}</dd>
                </div>
              </dl>
            }
          </div>
          <div hlmCardContent>
            <pu-heatmap [entries]="monitorDetailYearlyUptimeStore.entities()" />
          </div>
        </section>
      }
    } @placeholder {
      <hlm-skeleton class="h-60 w-full" />
    }
  `,
  selector: 'pu-monitor-detail',
  host: {class: '@container grid grid-cols-1 gap-4'},
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [InfiniteCheckResultsStore, StatusChangesStore],
  imports: [
    DurationPipe,
    Heatmap,
    InfiniteUptimeTimeline,
    MonitorInfo,
    MonitorOutages,
    MonitorPerformance,
    NgIcon,
    RouterLink,
    TranslocoPipe,
    HlmAlertImports,
    HlmButtonImports,
    HlmCardImports,
    HlmSkeletonImports,
  ],
})
export class MonitorDetail {
  protected readonly monitorDetailStore = inject(MonitorDetailStore);
  protected readonly monitorDetailYearlyUptimeStore = inject(MonitorDetailsYearlyUptimeStore);
  protected readonly infiniteCheckResultsStore = inject(InfiniteCheckResultsStore);
  private readonly statusChangesStore = inject(StatusChangesStore);

  readonly monitorId = input.required<string>();

  /** The duration grows with every new check */
  protected readonly currentOutage = computed(() => {
    const now = this.infiniteCheckResultsStore.entities().length ? Date.now() : 0;
    const outage = this.statusChangesStore.outages()[0];
    return this.monitorDetailStore.monitor()?.status === 'DOWN' && outage && !outage.end
      ? {...outage, duration: now - outage.start}
      : undefined;
  });

  constructor() {
    this.monitorDetailYearlyUptimeStore.loadByMonitorId(this.monitorId);
    this.statusChangesStore.load(this.monitorId);

    this.infiniteCheckResultsStore.load(
      computed(() => ({
        monitorId: this.monitorId(),
        page: this.infiniteCheckResultsStore.page(),
      })),
    );
  }
}
