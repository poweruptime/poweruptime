import {DatePipe} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmTooltipImports} from '@spartan-ng/helm/tooltip';

import {BackendType} from '@app/api';
import {MonitorStatusBackground} from '@app/directives';

import {MONITOR_STATUSES} from '../monitor-status';

/** The latest checks, newest first, as bars that share the available width */
@Component({
  template: `
    @for (result of checkResults(); track result.id) {
      <div
        class="h-full max-w-3 flex-1 rounded-[3px]"
        [hlmTooltip]="info"
        [monitor-status-background]="result.status"></div>
      <ng-template #info>
        {{ statuses[result.status].label | transloco }} ·
        {{ result.createdAt | date: 'dd.MM. HH:mm:ss' }}
      </ng-template>
    }
    <!-- Keeps the bars of a new monitor as narrow as all others -->
    @for (i of missing(); track i) {
      <div class="bg-muted h-full max-w-3 flex-1 rounded-[3px]"></div>
    }
  `,
  selector: 'pu-uptime-bars',
  host: {class: 'flex h-5 w-full gap-[3px]', 'aria-hidden': 'true'},
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, TranslocoPipe, MonitorStatusBackground, HlmTooltipImports],
})
export class UptimeBars {
  readonly checkResults = input.required<BackendType['CheckResultMinResponse'][]>();
  readonly size = input(22);

  protected readonly statuses = MONITOR_STATUSES;
  protected readonly missing = computed(() =>
    Array.from({length: Math.max(this.size() - this.checkResults().length, 0)}, (_, i) => i),
  );
}
