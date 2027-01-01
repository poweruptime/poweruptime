import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {RouterLink} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmTooltipImports} from '@spartan-ng/helm/tooltip';

import {BackendType} from '@app/api';
import {MonitorStatus, UptimeTimeline} from '@app/components/monitor';

@Component({
  template: `
    <div class="flex flex-col gap-4">
      @for (monitor of monitors(); track monitor.id) {
        <div class="flex flex-col justify-between gap-y-2 lg:flex-row lg:items-center">
          <div class="inline-flex items-center gap-4">
            <!-- Same width for all where there is space, so that the names line up -->
            <div class="shrink-0 lg:w-28">
              <pu-monitor-status
                [status]="monitor.status"
                [uptime]="monitor.oneDayUptime"
                [hlmTooltip]="tooltip" />
            </div>
            <ng-template #tooltip>
              <span>
                @if (monitor.status === 'UP') {
                  {{ 'monitor.oneDayUptime' | transloco }}
                } @else {
                  {{ 'general.status' | transloco }}
                }
              </span>
            </ng-template>

            <a
              class="inline-flex items-center gap-2 text-xl"
              [routerLink]="'/public/m/' + monitor.id"
              size="lg"
              variant="ghost"
              hlmBtn>
              {{ monitor.name }}
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapBoxArrowUpRight" />
            </a>
          </div>
          <div class="tl-container">
            <pu-uptime-timeline [checkResults]="monitor.lastCheckResults" [size]="2" />
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    @media (min-width: 1024px) {
      pu-uptime-timeline {
        min-width: 32rem;
      }

      .tl-container {
        min-width: 32rem;
      }
    }
  `,
  selector: 'pu-status-page-monitor-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    TranslocoPipe,
    UptimeTimeline,
    MonitorStatus,
    HlmTooltipImports,
    HlmButtonImports,
    NgIcon,
  ],
})
export class StatusPageMonitorList {
  readonly monitors = input.required<BackendType['PublicMonitorMinResponse'][]>();
}
