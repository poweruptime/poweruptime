import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';

import {BackendType} from '@app/api';
import {MonitorStatusTextBackground} from '@app/directives';

export type Status = BackendType['MonitorResponse']['status'];

// i(lucideCircleCheck, lucideCircleX, lucideClock, lucideWrench, lucideCirclePause)
export const MONITOR_STATUSES: Record<Status, {icon: string; label: string}> = {
  UP: {icon: 'lucideCircleCheck', label: 'monitor.status.up'},
  DOWN: {icon: 'lucideCircleX', label: 'monitor.status.down'},
  PENDING: {icon: 'lucideClock', label: 'monitor.status.pending'},
  MAINTENANCE: {icon: 'lucideWrench', label: 'monitor.status.maintenance'},
  PAUSED: {icon: 'lucideCirclePause', label: 'monitor.status.paused'},
};

/** Badge with an icon and a color for each status, so that the color is never the only hint */
@Component({
  template: `
    @let it = badge();
    @let _uptime = uptime();
    <span
      class="inline-flex w-fit items-center rounded-4xl whitespace-nowrap"
      [class]="size() === 'lg' ? 'h-8 gap-1.5 px-3 text-lg' : 'h-6 gap-1 px-2 text-xs tabular-nums'"
      [monitor-status-text-background]="status()">
      <ng-icon
        [class]="size() === 'lg' ? 'text-[length:--spacing(4.5)]' : 'text-[length:--spacing(3.5)]'"
        [name]="it.icon" />
      @if (_uptime && status() === 'UP') {
        <span class="sr-only">{{ it.label | transloco }}</span>
        {{ _uptime }}
      } @else {
        {{ it.label | transloco }}
      }
    </span>
  `,
  selector: 'pu-monitor-status',
  host: {class: 'inline-flex'},
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MonitorStatusTextBackground, NgIcon, TranslocoPipe],
})
export class MonitorStatus {
  readonly status = input.required<Status>();
  /** Shown in place of the label while the monitor is up */
  readonly uptime = input<string>();
  readonly size = input<'default' | 'lg'>('default');

  protected readonly badge = computed(() => MONITOR_STATUSES[this.status()]);
}
