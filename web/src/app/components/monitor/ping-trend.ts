import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';

import {MonitorStatusText} from '@app/directives';

/** Change of the ping compared with the period before, as text so that the color is not the only hint */
@Component({
  template: `
    @let _percentage = percentage();
    @if (_percentage) {
      @let isSlower = _percentage > 0;
      <span class="inline-flex items-center gap-1" [monitor-status-text]="isSlower ? 'DOWN' : 'UP'">
        <ng-icon [name]="isSlower ? 'lucideArrowUp' : 'lucideArrowDown'" />
        {{
          (isSlower ? 'monitor.details.slower' : 'monitor.details.faster')
            | transloco: {value: absolute()}
        }}
      </span>
    }
  `,
  selector: 'pu-ping-trend',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, TranslocoPipe, MonitorStatusText],
})
export class PingTrend {
  // i(lucideArrowUp, lucideArrowDown)
  readonly percentage = input(0, {transform: (it: string | undefined) => Number(it ?? 0)});

  protected readonly absolute = computed(() => Math.abs(Math.round(this.percentage())));
}
