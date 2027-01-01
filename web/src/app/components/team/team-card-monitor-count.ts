import {Component, input} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmTooltipImports} from '@spartan-ng/helm/tooltip';

import {BackendType} from '@app/api';
import {MonitorStatusText} from '@app/directives';

@Component({
  template: `
    @let dashboard = team().dashboard;

    <div class="flex flex-wrap justify-between gap-x-4 gap-y-0.5">
      <div>{{ 'team.monitors' | transloco: dashboard }}</div>
      <div class="flex flex-wrap gap-x-2">
        <span
          class="inline-flex items-center gap-1"
          [monitor-status-text]="'UP'"
          [hlmTooltip]="'team.counts.up' | transloco">
          <ng-icon class="text-[length:--spacing(3.5)]" name="lucideCircleCheck" />
          {{ dashboard.upCount }}
        </span>
        <span
          class="inline-flex items-center gap-1"
          [monitor-status-text]="'DOWN'"
          [hlmTooltip]="'team.counts.down' | transloco">
          <ng-icon class="text-[length:--spacing(3.5)]" name="lucideCircleX" />
          {{ dashboard.downCount }}
        </span>
        <span
          class="inline-flex items-center gap-1"
          [monitor-status-text]="'MAINTENANCE'"
          [hlmTooltip]="'team.counts.maintenance' | transloco">
          <ng-icon class="text-[length:--spacing(3.5)]" name="lucideWrench" />
          {{ dashboard.maintenanceCount }}
        </span>
        <span
          class="inline-flex items-center gap-1"
          [monitor-status-text]="'PAUSED'"
          [hlmTooltip]="'team.counts.paused' | transloco">
          <ng-icon class="text-[length:--spacing(3.5)]" name="lucideCirclePause" />
          {{ dashboard.pausedCount }}
        </span>
      </div>
    </div>
  `,
  selector: 'pu-team-card-monitor-count',
  imports: [MonitorStatusText, NgIcon, TranslocoPipe, HlmTooltipImports],
})
export class TeamCardMonitorCount {
  readonly team = input.required<BackendType['TeamResponse']>();
}
