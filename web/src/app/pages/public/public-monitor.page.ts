import {ChangeDetectionStrategy, Component, DOCUMENT, effect, inject, input} from '@angular/core';

import {GlobalMetadata, NgxMetaService} from '@davidlj95/ngx-meta/core';
import {OpenGraphMetadata} from '@davidlj95/ngx-meta/open-graph';
import {TranslocoPipe, TranslocoService} from '@jsverse/transloco';
import {HlmCardImports} from '@spartan-ng/helm/card';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';
import {s_cut} from 'dfts-helper';

import {Heatmap, RefreshInComponent} from '@app/components';
import {MonitorStatus, PingChart, Stat, UptimeTimeline} from '@app/components/monitor';
import {MonitorDetailsYearlyUptimeStore, PublicMonitorDetailStore} from '@app/services';

@Component({
  template: `
    <div class="flex flex-col gap-8">
      @if (publicMonitorDetailStore.monitor(); as monitor) {
        <div class="flex items-center gap-4">
          <h1 class="text-4xl font-bold">{{ monitor.name }}</h1>

          <pu-monitor-status [status]="monitor.status" size="lg" />
        </div>

        <section class="gap-2" hlmCard>
          <div hlmCardHeader>
            <h2 class="text-lg" hlmCardTitle>{{ 'monitor.details.latestChecks' | transloco }}</h2>
          </div>
          <div hlmCardContent>
            <pu-uptime-timeline [checkResults]="monitor.lastCheckResults" />
          </div>
        </section>

        @let uptime = monitor.statistics.uptime;
        @let ping = monitor.statistics.ping.oneDay;
        <section class="p-0" hlmCard>
          <div class="bg-border grid grid-cols-2 gap-px lg:grid-cols-4">
            <pu-stat [label]="'monitor.details.uptime' | transloco">
              {{ uptime.oneDay }}
              <span hint>{{ 'monitor.details.range.day' | transloco }}</span>
            </pu-stat>
            <pu-stat [label]="'monitor.details.uptime' | transloco">
              {{ uptime.oneWeek }}
              <span hint>{{ 'monitor.details.range.week' | transloco }}</span>
            </pu-stat>
            <pu-stat [label]="'monitor.details.uptime' | transloco">
              {{ uptime.oneMonth }}
              <span hint>{{ 'monitor.details.range.month' | transloco }}</span>
            </pu-stat>
            <pu-stat [label]="'monitor.details.averagePing' | transloco">
              {{ ping ? ping.averagePingMs + ' ms' : '–' }}
              <span hint>{{ 'monitor.details.range.day' | transloco }}</span>
            </pu-stat>
          </div>
        </section>
      }

      @defer (hydrate on hover) {
        @if (monitorDetailYearlyUptimeStore.isPending()) {
          <hlm-skeleton class="h-64 w-full" />
        } @else {
          <section hlmCard>
            <div hlmCardHeader>
              <h2 class="text-lg" hlmCardTitle>{{ 'monitor.details.dailyUptime' | transloco }}</h2>
            </div>
            <div hlmCardContent>
              <pu-heatmap [entries]="monitorDetailYearlyUptimeStore.entities()" />
            </div>
          </section>
        }
      } @placeholder {
        <hlm-skeleton class="h-64 w-full" />
      }

      <!-- Hyrdate breaks the chart-->
      @defer (on idle) {
        @if (publicMonitorDetailStore.isPending()) {
          <hlm-skeleton class="w-full" style="height: 24rem" />
        } @else {
          <section hlmCard>
            <div hlmCardHeader>
              <h2 class="text-lg" hlmCardTitle>{{ 'monitor.details.responseTime' | transloco }}</h2>
            </div>
            <div hlmCardContent>
              <pu-ping-chart [chart]="publicMonitorDetailStore.pingChart()" [height]="280" />
            </div>
          </section>
        }
      } @placeholder {
        <hlm-skeleton class="w-full" style="height: 24rem" />
      }

      <refresh-in />
    </div>
  `,

  selector: 'public-monitor-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RefreshInComponent,
    Heatmap,
    UptimeTimeline,
    PingChart,
    MonitorStatus,
    HlmSkeletonImports,
    HlmCardImports,
    TranslocoPipe,
    Stat,
  ],
})
export class PublicMonitorPage {
  private readonly ngxMetaService = inject(NgxMetaService);
  private readonly translocoService = inject(TranslocoService);
  private readonly document = inject(DOCUMENT);
  private readonly origin = this.document.location.origin;

  readonly monitorId = input<string>();

  readonly publicMonitorDetailStore = inject(PublicMonitorDetailStore);
  readonly monitorDetailYearlyUptimeStore = inject(MonitorDetailsYearlyUptimeStore);

  constructor() {
    this.publicMonitorDetailStore.loadMonitorById(this.monitorId);
    this.monitorDetailYearlyUptimeStore.loadByMonitorId(this.monitorId);

    effect(() => {
      const monitor = this.publicMonitorDetailStore.monitor();

      if (!monitor) {
        return;
      }

      const title = `${monitor.name} monitor`;
      const description = s_cut(
        `${monitor.status === 'UP' ? 'Service operational.' : 'Service experiences issues'}. ${monitor.description ?? ''}`,
        200,
        '...',
      );

      this.ngxMetaService.set({
        // It removes the language of the page otherwise
        locale: this.translocoService.getActiveLang(),
        title: `${title} - poweruptime`,
        description,
        openGraph: {
          description,
          type: 'website',
          siteName: 'poweruptime',
          url: this.document.location.href,
          title: `${title} - ${monitor.status}`,
          image: {
            url: `${this.origin}/bff/v1/og/monitor?id=${monitor.id}`,
            alt: `Image showing the name, description and the ${monitor.status} status`,
            type: 'image/png',
          },
        },
      } satisfies GlobalMetadata & OpenGraphMetadata);
    });
  }
}
