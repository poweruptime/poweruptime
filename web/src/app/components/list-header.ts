import {ChangeDetectionStrategy, Component, input} from '@angular/core';

import {FilterBar} from './filter-bar';

/**
 * Top of a list page: heading, main action (`action` attribute) and visible filters.
 * Filters are stored in query parameters that start with `filter.`
 */
@Component({
  template: `
    <div class="flex min-h-9 flex-wrap items-center justify-between gap-3">
      <h1 class="text-3xl font-semibold">{{ title() }}</h1>
      <div class="flex flex-wrap items-center gap-2">
        <ng-content select="[action]" />
      </div>
    </div>

    <pu-filter-bar><ng-content /></pu-filter-bar>
  `,
  selector: 'pu-list-header',
  host: {class: 'grid gap-4'},
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FilterBar],
})
export class ListHeader {
  readonly title = input.required<string>();
}
