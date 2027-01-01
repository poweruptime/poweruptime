import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {RouterLink} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {injectQueryParams} from 'ngxtension/inject-query-params';
import {linkedQueryParam} from 'ngxtension/linked-query-param';

import {IsTeamAdmin} from '@app/directives';
import {SelectedTeamStore, StatusPagesStore} from '@app/services';

import {hasActiveFilters} from '../filter-bar';
import {ListHeader} from '../list-header';
import {SearchInput} from '../search-input';
import {StatusPageTable} from './status-page-table';
import {StatusPagesEmpty} from './status-pages-empty';

@Component({
  template: `
    <div class="grid grid-cols-1 gap-4">
      @let _isEmpty = statusPagesStore.isEmpty() && !hasActiveFilters();
      <pu-list-header [title]="'general.statusPages' | transloco">
        <div action>
          @if (!_isEmpty) {
            <a *isTeamAdmin hlmBtn routerLink="new">
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPlusCircle" />
              {{ 'statusPage.edit.create' | transloco }}
            </a>
          }
        </div>
        @if (!_isEmpty) {
          <pu-search-input [(value)]="searchFilter" />
        }
      </pu-list-header>

      @if (_isEmpty) {
        <pu-status-pages-empty />
      } @else {
        <pu-status-page-table />
      }
    </div>
  `,
  selector: 'pu-status-page-list',
  imports: [
    SearchInput,
    ListHeader,
    RouterLink,
    TranslocoPipe,
    IsTeamAdmin,
    StatusPageTable,
    HlmButtonImports,
    NgIcon,
    StatusPagesEmpty,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusPageList {
  protected readonly statusPagesStore = inject(StatusPagesStore);

  protected readonly hasActiveFilters = injectQueryParams(hasActiveFilters('filter.'));

  protected searchFilter = linkedQueryParam('filter.name', {
    stringify: (value) => (value.length > 0 ? value : null),
  });

  constructor() {
    this.statusPagesStore.setSearch(this.searchFilter);

    const teamId = inject(SelectedTeamStore).selectedTeamId;

    this.statusPagesStore.load(
      computed(() => ({
        teamId: teamId(),
        search: this.statusPagesStore.search(),
        ...this.statusPagesStore.pageable(),
      })),
    );
  }
}
