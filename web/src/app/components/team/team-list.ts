import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {RouterLink} from '@angular/router';

import {map} from 'rxjs';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {rxMethod} from '@ngrx/signals/rxjs-interop';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmLabelImports} from '@spartan-ng/helm/label';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';
import {linkedQueryParam, paramToBoolean} from 'ngxtension/linked-query-param';

import {TeamsStore} from '@app/services';

import {ListHeader} from '../list-header';
import {SearchInput} from '../search-input';
import {TeamTable} from './team-table';

@Component({
  template: `
    <div class="grid grid-cols-1 gap-4">
      <pu-list-header [title]="'general.teams' | transloco">
        @if (showDeleted()) {
          <button
            [disabled]="!teamsStore.hasValue() || teamsStore.isPending()"
            (click)="teamsStore.restoreSelection()"
            action
            hlmBtn
            variant="secondary"
            type="button">
            <ng-icon class="text-[length:--spacing(4)]" name="bootstrapArrowCounterclockwise" />
            {{ 'general.restore' | transloco }}
          </button>
        }
        <a action hlmBtn routerLink="/t/new">
          <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPlusCircle" />
          {{ 'team.create.create' | transloco }}
        </a>

        <pu-search-input [(value)]="searchFilter" />

        <label hlmLabel for="showDeleted">
          <hlm-switch [(checked)]="showDeleted" inputId="showDeleted" />
          {{ 'general.deleted' | transloco }}
        </label>
      </pu-list-header>

      <pu-team-table [showDeleted]="showDeleted()" />
    </div>
  `,
  selector: 'pu-team-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [TeamsStore],
  imports: [
    SearchInput,
    ListHeader,
    NgIcon,
    RouterLink,
    TranslocoPipe,
    TeamTable,
    HlmButtonImports,
    HlmLabelImports,
    HlmSwitchImports,
  ],
})
export class TeamList {
  readonly teamsStore = inject(TeamsStore);

  searchFilter = linkedQueryParam('filter.name', {
    stringify: (value) => (value.length > 0 ? value : null),
  });

  showDeleted = linkedQueryParam('filter.deleted', {
    parse: paramToBoolean({defaultValue: false}),
    stringify: (it) => (it === true ? 'true' : null),
  });

  constructor() {
    this.teamsStore.setName(this.searchFilter);
    this.teamsStore.setDeleted(this.showDeleted);

    this.teamsStore.load(
      computed(() => ({
        name: this.teamsStore.name(),
        deleted: this.teamsStore.deleted(),
        ...this.teamsStore.pageable(),
      })),
    );

    const setColumnsToDisplay = rxMethod<{
      includeSelectColumn: boolean | undefined;
      includeActions: boolean | undefined;
    }>(
      map(({includeSelectColumn, includeActions}) => {
        let it = ['name', 'personalUser.id', 'monitorCount'];

        if (includeSelectColumn) {
          it = ['select', ...it];
        }

        if (includeActions) {
          it.push('actions');
        }

        this.teamsStore.setColumnsToDisplay(it);
      }),
    );

    setColumnsToDisplay(
      computed(() => ({
        includeSelectColumn: this.teamsStore.deleted(),
        includeActions: !this.teamsStore.deleted(),
      })),
    );
  }
}
