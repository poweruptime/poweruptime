import {SlicePipe} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {RouterLink} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmLabelImports} from '@spartan-ng/helm/label';
import {HlmSelectImports} from '@spartan-ng/helm/select';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';
import {injectQueryParams} from 'ngxtension/inject-query-params';
import {linkedQueryParam, paramToBoolean} from 'ngxtension/linked-query-param';

import {BackendType} from '@app/api';
import {IsTeamAdmin} from '@app/directives';
import {NotificationMethodsStore, SelectedTeamStore} from '@app/services';
import {arrayToParam, paramToArray} from '@app/util';

import {hasActiveFilters} from '../filter-bar';
import {ListHeader} from '../list-header';
import {SearchInput} from '../search-input';
import {NotificationMethodTable} from './notification-method-table';
import {NotificationMethodsEmpty} from './notification-methods-empty';

@Component({
  template: `
    <div class="grid grid-cols-1 gap-4">
      @let _isEmpty = notificationMethodsStore.isEmpty() && !hasActiveFilters();
      <pu-list-header [title]="'general.notificationMethods' | transloco">
        <div action>
          @if (!_isEmpty) {
            <a *isTeamAdmin hlmBtn routerLink="new">
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPlusCircle" />
              {{ 'notificationMethod.edit.create' | transloco }}
            </a>
          }
        </div>
        @if (!_isEmpty) {
          <div class="flex items-center gap-3">
            <label hlmLabel for="types">{{ 'general.type' | transloco }}</label>
            <hlm-select-multiple class="inline-block" [(value)]="typesFilter">
              <hlm-select-trigger class="min-w-48" buttonId="types">
                <hlm-select-placeholder>{{ 'general.all' | transloco }}</hlm-select-placeholder>
                <ng-template hlmSelectValues let-values>
                  <hlm-select-values-content>
                    @for (value of values | slice: 0 : 2; track value) {
                      {{ value }}{{ !$last ? ',' : '' }}
                    }
                    @if (values.length > 2) {
                      (+{{ values.length - 2 }} more)
                    }
                  </hlm-select-values-content>
                </ng-template>
              </hlm-select-trigger>
              <hlm-select-content *hlmSelectPortal>
                <hlm-select-group>
                  @for (type of types; track type.value) {
                    <hlm-select-item [value]="type.value">{{ type.name }}</hlm-select-item>
                  }
                </hlm-select-group>
              </hlm-select-content>
            </hlm-select-multiple>
          </div>

          <pu-search-input [(value)]="searchFilter" />

          <label hlmLabel for="useByDefault">
            <hlm-switch [(checked)]="useByDefaultFilter" inputId="useByDefault" />
            {{ 'notificationMethod.edit.useByDefault' | transloco }}
          </label>
        }
      </pu-list-header>

      @if (_isEmpty) {
        <pu-notification-methods-empty />
      } @else {
        <pu-notification-method-table />
      }
    </div>
  `,
  selector: 'pu-notification-method-list',
  imports: [
    SearchInput,
    ListHeader,
    RouterLink,
    TranslocoPipe,
    IsTeamAdmin,
    NotificationMethodTable,
    HlmButtonImports,
    NgIcon,
    HlmSelectImports,
    HlmLabelImports,
    HlmSwitchImports,
    NotificationMethodsEmpty,
    SlicePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationMethodList {
  protected readonly notificationMethodsStore = inject(NotificationMethodsStore);

  protected readonly hasActiveFilters = injectQueryParams(hasActiveFilters('filter.'));

  protected readonly searchFilter = linkedQueryParam('filter.name', {
    stringify: (value) => (value.length > 0 ? value : null),
  });
  protected readonly typesFilter = linkedQueryParam('filter.type', {
    parse: paramToArray<BackendType['NotificationMethodResponse']['data']['_type']>(),
    stringify: arrayToParam(),
  });
  protected readonly useByDefaultFilter = linkedQueryParam('filter.useByDefault', {
    parse: paramToBoolean({defaultValue: false}),
    stringify: (it) => (it === true ? 'true' : null),
  });

  constructor() {
    this.notificationMethodsStore.setSearch(this.searchFilter);
    this.notificationMethodsStore.setTypes(this.typesFilter);
    this.notificationMethodsStore.setUseByDefault(this.useByDefaultFilter);

    const teamId = inject(SelectedTeamStore).selectedTeamId;

    this.notificationMethodsStore.load(
      computed(() => ({
        teamId: teamId(),
        search: this.notificationMethodsStore.search(),
        types: this.notificationMethodsStore.types(),
        useByDefault: this.notificationMethodsStore.useByDefault(),
        ...this.notificationMethodsStore.pageable(),
      })),
    );
  }

  protected readonly types = [
    {value: 'APPRISE' as const, name: 'Apprise'},
    {value: 'DISCORD' as const, name: 'Discord'},
    {value: 'EMAIL' as const, name: 'Email'},
    {value: 'TEAMS' as const, name: 'Microsoft Teams'},
    {value: 'NTFY' as const, name: 'ntfy'},
    {value: 'SLACK' as const, name: 'Slack'},
    {value: 'TELEGRAM' as const, name: 'Telegram'},
    {value: 'WEBHOOK' as const, name: 'Webhook'},
  ];
}
