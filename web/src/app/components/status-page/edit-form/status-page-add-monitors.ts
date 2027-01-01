import {ChangeDetectionStrategy, Component, computed, input, output, signal} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmButtonImports} from '@spartan-ng/helm/button';

import {injectAPI} from '@app/api';
import {MonitorRow, PickableMonitor} from '@app/components/monitor/monitor-row';
import {PagedList, PickList, PickRow, injectPagedList} from '@app/components/pick-list';
import {SearchInput} from '@app/components/search-input';

/** Content of the popup that adds monitors to a group. Starts from scratch whenever it is opened */
@Component({
  template: `
    <pu-pick-list
      class="[&>div]:rounded-none [&>div]:border-0 [&>div]:bg-transparent"
      [(selected)]="selected"
      [emptyText]="'statusPage.edit.monitors.allUsed' | transloco"
      [exclude]="usedIds()"
      [filtered]="!!search()?.trim()"
      [header]="false"
      [label]="'general.monitors' | transloco"
      [list]="list"
      long>
      <pu-search-input class="sm:w-full" [(value)]="search" filters />
      <ng-template [puPickRow]="list" let-monitor>
        <pu-monitor-row [monitor]="monitor" />
      </ng-template>
    </pu-pick-list>
    <div class="flex items-center justify-end gap-2 border-t p-3">
      <button (click)="dismissed.emit()" hlmBtn size="sm" type="button" variant="ghost">
        {{ 'general.cancel' | transloco }}
      </button>
      <button
        class="tabular-nums"
        [disabled]="selected().length === 0"
        (click)="added.emit(selected())"
        hlmBtn
        size="sm"
        type="button">
        {{
          selected().length
            ? ('statusPage.edit.monitors.addCount' | transloco: {count: selected().length})
            : ('general.add' | transloco)
        }}
      </button>
    </div>
  `,
  selector: 'pu-status-page-add-monitors',
  host: {class: 'block'},
  imports: [TranslocoPipe, MonitorRow, PickList, PickRow, SearchInput, HlmButtonImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusPageAddMonitors {
  private readonly api = injectAPI();

  readonly teamId = input.required<string | undefined>();
  /** A monitor can be in one group only */
  readonly usedIds = input.required<ReadonlySet<string>>();

  readonly added = output<PickableMonitor[]>();
  readonly dismissed = output();

  protected readonly selected = signal<PickableMonitor[]>([]);
  protected readonly search = signal<string | null>('');
  private readonly query = computed(() => {
    const teamId = this.teamId();
    return teamId
      ? {teamId, name: this.search()?.trim() || undefined, sort: ['name_asc']}
      : undefined;
  });
  protected readonly list: PagedList<PickableMonitor> = injectPagedList(this.query, (query) =>
    this.api.get('/v1/monitor', {params: {query}}),
  );
}
