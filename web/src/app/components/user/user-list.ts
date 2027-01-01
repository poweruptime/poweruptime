import {ChangeDetectionStrategy, Component, Signal, computed, inject} from '@angular/core';
import {RouterLink} from '@angular/router';

import {TranslocoPipe, TranslocoService} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmLabelImports} from '@spartan-ng/helm/label';
import {HlmSelectImports} from '@spartan-ng/helm/select';
import {linkedQueryParam} from 'ngxtension/linked-query-param';

import {BackendType} from '@app/api';
import {UsersStore} from '@app/services';

import {ListHeader} from '../list-header';
import {SearchInput} from '../search-input';
import {UserTable} from './user-table';

@Component({
  template: `
    <div class="grid grid-cols-1 gap-4">
      <pu-list-header [title]="'general.users' | transloco">
        <a action hlmBtn routerLink="new">
          <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPersonFillAdd" />
          {{ 'instanceSettings.inviteUser' | transloco }}
        </a>

        <div class="flex items-center gap-3">
          <label hlmLabel for="activated">{{ 'general.status' | transloco }}</label>
          <hlm-select [(value)]="activatedFilter" [itemToString]="activatedLabel">
            <hlm-select-trigger class="min-w-40" buttonId="activated">
              <hlm-select-value [placeholder]="'general.all' | transloco" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-group>
                <hlm-select-item [value]="null">{{ 'general.all' | transloco }}</hlm-select-item>
                <hlm-select-item value="true">
                  {{ 'general.activated' | transloco }}
                </hlm-select-item>
                <hlm-select-item value="false">
                  {{ 'general.notActivated' | transloco }}
                </hlm-select-item>
              </hlm-select-group>
            </hlm-select-content>
          </hlm-select>
        </div>

        <div class="flex items-center gap-3">
          <label hlmLabel for="role">{{ 'general.role' | transloco }}</label>
          <hlm-select [(value)]="roleFilter" [itemToString]="roleLabel">
            <hlm-select-trigger class="min-w-32" buttonId="role">
              <hlm-select-value [placeholder]="'general.all' | transloco" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-group>
                <hlm-select-item [value]="null">{{ 'general.all' | transloco }}</hlm-select-item>
                <hlm-select-item value="USER">{{ 'general.user' | transloco }}</hlm-select-item>
                <hlm-select-item value="ADMIN">{{ 'general.admin' | transloco }}</hlm-select-item>
              </hlm-select-group>
            </hlm-select-content>
          </hlm-select>
        </div>

        <pu-search-input [(value)]="searchFilter" />
      </pu-list-header>

      <pu-user-table />
    </div>
  `,
  selector: 'pu-user-list',
  providers: [UsersStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SearchInput,
    ListHeader,
    RouterLink,
    TranslocoPipe,
    UserTable,
    HlmButtonImports,
    NgIcon,
    HlmLabelImports,
    HlmSelectImports,
  ],
})
export class UserList {
  readonly usersStore = inject(UsersStore);
  private readonly transloco = inject(TranslocoService);

  searchFilter = linkedQueryParam('filter.search', {
    stringify: (value) => (value.length > 0 ? value : null),
  });
  roleFilter = linkedQueryParam<BackendType['UserResponse']['role'] | ''>('filter.role', {
    stringify: (value) => ((value?.length ?? 0) > 0 ? value : null),
  });
  activatedFilter = linkedQueryParam<'true' | 'false'>('filter.activated');

  protected readonly roleLabel = (role: string | null) =>
    this.transloco.translate(role === 'ADMIN' ? 'general.admin' : 'general.user');
  protected readonly activatedLabel = (activated: string | null) =>
    this.transloco.translate(activated === 'true' ? 'general.activated' : 'general.notActivated');

  constructor() {
    this.usersStore.setSearch(this.searchFilter);
    this.usersStore.setRole(this.roleFilter as Signal<BackendType['UserResponse']['role']>);
    this.usersStore.setActivated(
      computed(() => {
        const activated = this.activatedFilter();
        return activated ? activated === 'true' : null;
      }),
    );

    this.usersStore.load(
      computed(() => ({
        search: this.usersStore.search(),
        activated: this.usersStore.activated(),
        role: this.usersStore.role(),
        ...this.usersStore.pageable(),
      })),
    );
  }
}
