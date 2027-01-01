import {ChangeDetectionStrategy, Component, inject, viewChild} from '@angular/core';
import {RouterLink} from '@angular/router';

import {HlmPaginator, HlmPaginatorImports} from '@dafnik/paginator';
import {HlmSort, HlmSortImports} from '@dafnik/sort';
import {HlmDataTableImports} from '@dafnik/table';
import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {InitialsPipe} from '@spartan-ng/brain/avatar';
import {HlmAvatarImports} from '@spartan-ng/helm/avatar';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmTableContainer} from '@spartan-ng/helm/table';
import {HlmTooltipImports} from '@spartan-ng/helm/tooltip';
import {StopPropagationDirective} from 'dfx-helper';

import {TableEmpty, TableLoadingBar} from '@app/components';
import {UsersStore} from '@app/services';
import {trackBy} from '@app/util';

@Component({
  template: `
    <div class="flex flex-col gap-2">
      <div class="overflow-hidden">
        <div hlmTableContainer>
          <table
            [dataSource]="usersStore.entities()"
            [hlmSortActive]="usersStore.sortBy()"
            [hlmSortDirection]="usersStore.sortDirection()"
            [trackBy]="trackBy"
            hlm-data-table
            hlmSort>
            <ng-container hlmColumnDef="name">
              <th *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                {{ 'general.name' | transloco }}
              </th>
              <td *hlmCellDef="let element" hlm-cell>
                <div class="flex items-center gap-1.5">
                  <hlm-avatar class="rounded-lg after:rounded-lg">
                    <span class="bg-muted text-muted-foreground rounded-lg" hlmAvatarFallback>
                      {{ element.name | initials }}
                    </span>
                  </hlm-avatar>
                  <div class="inline-flex flex-col gap-1">
                    <div class="inline-flex items-center gap-2">
                      <span>{{ element.name }}</span>
                      @if (element.role === 'ADMIN') {
                        <span
                          class="bg-primary text-primary-foreground"
                          hlmBadge
                          variant="secondary">
                          <ng-icon name="bootstrapStarFill" />
                          Admin
                        </span>
                      }
                    </div>
                    <span class="text-gray-600 dark:text-gray-400">
                      {{ element.email }}
                    </span>
                  </div>
                </div>
              </td>
            </ng-container>

            <ng-container hlmColumnDef="activated">
              <th *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                {{ 'general.status' | transloco }}
              </th>
              <td *hlmCellDef="let element" hlm-cell>
                <span hlmBadge variant="outline">
                  @if (element.activated) {
                    <ng-icon class="text-emerald-600" name="lucideCircleCheck" />
                    {{ 'general.activated' | transloco }}
                  } @else {
                    <ng-icon class="text-muted-foreground" name="lucideClock" />
                    {{ 'general.notActivated' | transloco }}
                  }
                </span>
              </td>
            </ng-container>

            <ng-container hlmColumnDef="actions">
              <th *hlmHeaderCellDef hlm-header-cell></th>
              <td *hlmCellDef="let element" hlm-cell>
                <a
                  [routerLink]="element.id + '/edit'"
                  [hlmTooltip]="'general.edit' | transloco"
                  hlmBtn
                  variant="ghost"
                  size="icon"
                  stopPropagation>
                  <span class="sr-only">{{ 'general.edit' | transloco }}</span>
                  <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPencilSquare" />
                </a>
              </td>
            </ng-container>

            <tr *hlmHeaderRowDef="usersStore.columnsToDisplay()" hlm-header-row></tr>
            <tr
              class="hover:cursor-pointer"
              *hlmRowDef="let row; columns: usersStore.columnsToDisplay()"
              [routerLink]="row.id + '/edit'"
              hlm-row></tr>
          </table>
        </div>
      </div>

      @if (usersStore.hasNoResults()) {
        <pu-table-empty />
      }

      <pu-table-loading-bar [loading]="usersStore.isPending()" />

      <hlm-paginator
        [class.hidden]="usersStore.hasNoResults()"
        [pageSizeOptions]="[10, 20, 50, 100, 200]"
        [pageSize]="usersStore.size()"
        [pageIndex]="usersStore.page()"
        [length]="usersStore.totalElements()"
        showFirstLastButtons />
    </div>
  `,
  styles: `
    @reference "#styles.css";

    .hlm-column-actions {
      @apply w-16 text-end;
    }
  `,
  selector: 'pu-user-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TableEmpty,
    TableLoadingBar,
    RouterLink,
    StopPropagationDirective,
    TranslocoPipe,
    HlmTableContainer,
    HlmDataTableImports,
    HlmSortImports,
    HlmPaginatorImports,
    HlmAvatarImports,
    HlmBadgeImports,
    HlmButtonImports,
    NgIcon,
    HlmTooltipImports,
    InitialsPipe,
  ],
})
export class UserTable {
  readonly usersStore = inject(UsersStore);

  private readonly paginator = viewChild.required(HlmPaginator);
  private readonly sort = viewChild.required(HlmSort);

  constructor() {
    this.usersStore.setHlmPaginator(this.paginator);
    this.usersStore.setHlmSort(this.sort);
  }

  protected readonly trackBy = trackBy;
}
