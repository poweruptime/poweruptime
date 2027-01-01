import {ChangeDetectionStrategy, Component, inject, viewChild} from '@angular/core';
import {RouterLink} from '@angular/router';

import {HlmPaginator, HlmPaginatorImports} from '@dafnik/paginator';
import {HlmSort, HlmSortImports} from '@dafnik/sort';
import {HlmDataTableImports} from '@dafnik/table';
import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmDropdownMenuImports} from '@spartan-ng/helm/dropdown-menu';
import {HlmTableContainer} from '@spartan-ng/helm/table';
import {StopPropagationDirective} from 'dfx-helper';

import {BackendType} from '@app/api';
import {TableEmpty, TableLoadingBar} from '@app/components';
import {IsTeamAdmin} from '@app/directives';
import {StatusPagesStore} from '@app/services';

@Component({
  template: `
    <div class="grid gap-2">
      <div class="overflow-hidden">
        <div hlmTableContainer>
          <table
            [dataSource]="statusPagesStore.entities()"
            [hlmSortActive]="statusPagesStore.sortBy()"
            [hlmSortDirection]="statusPagesStore.sortDirection()"
            [trackBy]="trackBy"
            hlm-data-table
            hlmSort>
            <ng-container hlmColumnDef="name">
              <th *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                {{ 'general.name' | transloco }}
              </th>
              <td *hlmCellDef="let element" hlm-cell>{{ element.name }}</td>
            </ng-container>

            <ng-container hlmColumnDef="slug">
              <th *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                {{ 'general.slug' | transloco }}
              </th>
              <td *hlmCellDef="let element" hlm-cell>{{ element.slug }}</td>
            </ng-container>

            <ng-container hlmColumnDef="actions">
              <th *hlmHeaderCellDef hlm-header-cell></th>
              <td *hlmCellDef="let element" hlm-cell>
                <button
                  *isTeamAdmin
                  [hlmDropdownMenuTrigger]="menu"
                  type="button"
                  hlmBtn
                  stopPropagation
                  variant="ghost">
                  <span class="sr-only">{{ 'general.openMenu' | transloco }}</span>
                  <ng-icon class="text-[length:--spacing(4)]" name="bootstrapThreeDotsVertical" />
                </button>

                <ng-template #menu>
                  <hlm-dropdown-menu class="w-56">
                    <hlm-dropdown-menu-label>
                      {{ 'general.options' | transloco }}
                    </hlm-dropdown-menu-label>

                    <hlm-dropdown-menu-group>
                      <a [routerLink]="element.slug" hlmDropdownMenuItem>
                        <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPencilSquare" />
                        {{ 'general.edit' | transloco }}
                      </a>
                      <a
                        [routerLink]="element.slug"
                        [queryParams]="{preview: 1}"
                        hlmDropdownMenuItem>
                        <ng-icon class="text-[length:--spacing(4)]" name="bootstrapEye" />
                        {{ 'general.preview' | transloco }}
                      </a>
                      <a [href]="'/public/s/' + element.slug" target="_blank" hlmDropdownMenuItem>
                        <ng-icon
                          class="text-[length:--spacing(4)]"
                          name="bootstrapBoxArrowUpRight" />
                        {{ 'general.public' | transloco }} {{ 'general.preview' | transloco }}
                      </a>
                      <button
                        (click)="statusPagesStore.delete(element.slug)"
                        type="button"
                        hlmDropdownMenuItem
                        variant="destructive">
                        <ng-icon class="text-[length:--spacing(4)]" name="bootstrapTrashFill" />
                        {{ 'general.delete' | transloco }}
                      </button>
                    </hlm-dropdown-menu-group>
                  </hlm-dropdown-menu>
                </ng-template>
              </td>
            </ng-container>

            <tr *hlmHeaderRowDef="statusPagesStore.columnsToDisplay()" hlm-header-row></tr>
            <tr
              class="hover:cursor-pointer"
              *hlmRowDef="let element; columns: statusPagesStore.columnsToDisplay()"
              [routerLink]="element.slug"
              hlm-row></tr>
          </table>
        </div>
      </div>

      @if (statusPagesStore.hasNoResults()) {
        <pu-table-empty />
      }

      <pu-table-loading-bar [loading]="statusPagesStore.isPending()" />

      <hlm-paginator
        [class.hidden]="statusPagesStore.hasNoResults()"
        [pageSizeOptions]="[10, 20, 50, 100, 200]"
        [pageSize]="statusPagesStore.size()"
        [pageIndex]="statusPagesStore.page()"
        [length]="statusPagesStore.totalElements()"
        showFirstLastButtons />
    </div>
  `,
  styles: `
    @reference "#styles.css";

    .hlm-column-name {
      @apply w-52 text-nowrap;
    }
    .hlm-column-slug {
      @apply text-nowrap;
    }
    .hlm-column-actions {
      @apply w-16 text-end;
    }
  `,
  selector: 'pu-status-page-table',
  imports: [
    RouterLink,
    StopPropagationDirective,
    TranslocoPipe,
    TableEmpty,
    TableLoadingBar,
    IsTeamAdmin,
    HlmTableContainer,
    HlmDataTableImports,
    HlmSortImports,
    HlmPaginatorImports,
    HlmDropdownMenuImports,
    HlmButtonImports,
    NgIcon,
    HlmDropdownMenuImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusPageTable {
  protected readonly statusPagesStore = inject(StatusPagesStore);

  private readonly paginator = viewChild.required(HlmPaginator);
  private readonly sort = viewChild.required(HlmSort);

  constructor() {
    this.statusPagesStore.setHlmPaginator(this.paginator);
    this.statusPagesStore.setHlmSort(this.sort);
  }

  protected readonly trackBy = (_: number, it: BackendType['StatusPageResponse']) => it.slug;
}
