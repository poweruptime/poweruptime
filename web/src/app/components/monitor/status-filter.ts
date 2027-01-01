import {ChangeDetectionStrategy, Component, input, model} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmToggleGroupImports} from '@spartan-ng/helm/toggle-group';
import {HlmTooltipImports} from '@spartan-ng/helm/tooltip';

import {MonitorStatusText} from '@app/directives';

import {MONITOR_STATUSES, Status} from './monitor-status';

/** One button per status. Nothing selected means all of them */
@Component({
  template: `
    @let _counts = counts();
    <hlm-toggle-group
      [class]="_counts ? 'w-full' : ''"
      [attr.aria-label]="'general.status' | transloco"
      [value]="value()"
      (valueChange)="value.set($any($event) ?? [])"
      type="multiple"
      variant="outline">
      @for (status of options(); track status) {
        @let it = statuses[status];
        @let _label = it.label | transloco;
        <button
          class="data-[state=on]:bg-accent tabular-nums"
          [class]="_counts ? 'flex-1' : 'px-3!'"
          [value]="status"
          [aria-label]="_counts ? _label + ' (' + (_counts[status] ?? 0) + ')' : _label"
          [hlmTooltip]="_counts ? _label : ''"
          hlmToggleGroupItem
          type="button">
          <ng-icon [monitor-status-text]="status" [name]="it.icon" />
          @if (_counts) {
            {{ _counts[status] ?? 0 }}
          } @else {
            <span class="max-sm:sr-only">{{ _label }}</span>
          }
        </button>
      }
    </hlm-toggle-group>
  `,
  selector: 'pu-status-filter',
  host: {class: 'block'},
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, TranslocoPipe, MonitorStatusText, HlmToggleGroupImports, HlmTooltipImports],
})
export class StatusFilter {
  readonly value = model.required<Status[] | null>();
  readonly options = input<Status[]>(['UP', 'DOWN', 'MAINTENANCE', 'PAUSED']);
  /** Shown in place of the labels */
  readonly counts = input<Partial<Record<Status, number>>>();

  protected readonly statuses = MONITOR_STATUSES;
}
