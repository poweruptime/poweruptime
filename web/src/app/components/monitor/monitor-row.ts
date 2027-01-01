import {ChangeDetectionStrategy, Component, input} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';

import {BackendType} from '@app/api';
import {Tag} from '@app/directives';
import {MonitorCheckerDataValueLabelPipe} from '@app/pipes';

import {MonitorStatus} from './monitor-status';

/** Saved selections come without the tags */
export type PickableMonitor = BackendType['MonitorMinResponse'] &
  Partial<Pick<BackendType['MonitorResponse'], 'tags'>>;

/** What somebody needs to recognize a monitor in a list */
@Component({
  template: `
    @let it = monitor();
    <div class="min-w-0 flex-1">
      <p class="truncate text-sm font-medium">{{ it.name }}</p>
      <p class="text-muted-foreground truncate text-xs">
        {{ it.type | monitorCheckerDataValueLabel | transloco }}
      </p>
    </div>
    @if (it.tags; as tags) {
      <div class="hidden min-w-0 shrink items-center gap-1.5 text-xs @md:flex">
        @for (tag of tags.slice(0, 2); track tag.name) {
          <span class="max-w-32 min-w-10 px-1.5 py-0.5" [pu-tag]="tag.variant">
            <span class="truncate">{{ tag.name }}</span>
          </span>
        }
        @if (tags.length > 2) {
          <span class="text-muted-foreground">+{{ tags.length - 2 }}</span>
        }
      </div>
    }
    <pu-monitor-status [status]="it.status" />
  `,
  selector: 'pu-monitor-row',
  host: {class: '@container flex items-center gap-3'},
  imports: [MonitorCheckerDataValueLabelPipe, MonitorStatus, Tag, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorRow {
  readonly monitor = input.required<PickableMonitor>();
}
