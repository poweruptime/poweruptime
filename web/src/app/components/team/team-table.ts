import {NgOptimizedImage} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  inject,
  input,
  viewChild,
} from '@angular/core';
import {RouterLink} from '@angular/router';

import {HlmPaginator, HlmPaginatorImports} from '@dafnik/paginator';
import {HlmSort, HlmSortImports} from '@dafnik/sort';
import {HlmDataTableImports} from '@dafnik/table';
import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmAvatarImports} from '@spartan-ng/helm/avatar';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmCheckboxImports} from '@spartan-ng/helm/checkbox';
import {HlmDropdownMenuImports} from '@spartan-ng/helm/dropdown-menu';
import {HlmTableContainer} from '@spartan-ng/helm/table';
import {StopPropagationDirective} from 'dfx-helper';

import {TableEmpty, TableLoadingBar} from '@app/components';
import {TeamsStore} from '@app/services';
import {trackBy} from '@app/util';

import {Pattern} from '../../directives';
import {BackendImagePipe} from '../../pipes';

@Component({
  template: `
    @let _showDeleted = showDeleted();
    <div class="grid gap-2">
      <div class="overflow-hidden">
        <div hlmTableContainer>
          <table
            [dataSource]="teamsStore.entities()"
            [hlmSortActive]="teamsStore.sortBy()"
            [hlmSortDirection]="teamsStore.sortDirection()"
            [trackBy]="trackBy"
            hlm-data-table
            hlmSort>
            <!-- Checkbox Column -->
            <ng-container hlmColumnDef="select">
              <th *hlmHeaderCellDef hlm-header-cell>
                <hlm-checkbox
                  [aria-label]="'team.selectAll' | transloco"
                  [checked]="teamsStore.isAllSelected()"
                  [indeterminate]="teamsStore.hasValue() && !teamsStore.isAllSelected()"
                  (checkedChange)="teamsStore.toggleAll()" />
              </th>
              <td *hlmCellDef="let row" hlm-cell>
                <hlm-checkbox
                  [aria-label]="'team.select' | transloco: {name: row.name}"
                  [checked]="teamsStore.isSelected(row)"
                  (checkedChange)="teamsStore.toggle(row)"
                  stopPropagation />
              </td>
            </ng-container>
            <ng-container hlmColumnDef="name">
              <th *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                {{ 'general.name' | transloco }}
              </th>
              <td *hlmCellDef="let element" hlm-cell>
                <div class="flex items-center gap-2">
                  <hlm-avatar class="size-8 rounded-lg after:rounded-lg">
                    @if (element.image?.fileId; as fileId) {
                      <img
                        class="rounded-lg"
                        [ngSrc]="fileId | backendImage"
                        [alt]="element.name + ' logo'"
                        priority
                        hlmAvatarImage
                        width="32"
                        height="32" />
                    }
                    <span hlmAvatarFallback>
                      <div class="aspect-square size-8 rounded-lg" [pu-pattern]="element.id"></div>
                    </span>
                  </hlm-avatar>
                  <span>{{ element.name }}</span>
                </div>
              </td>
            </ng-container>

            <ng-container hlmColumnDef="personalUser.id">
              <th *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                {{ 'general.personal' | transloco }}
              </th>
              <td *hlmCellDef="let element" hlm-cell>
                @if (element.personal) {
                  <span hlmBadge variant="secondary">{{ 'general.personal' | transloco }}</span>
                }
              </td>
            </ng-container>

            <ng-container hlmColumnDef="monitorCount">
              <th *hlmHeaderCellDef hlm-header-cell>{{ 'general.monitors' | transloco }}</th>
              <td *hlmCellDef="let element" hlm-cell>
                {{ element.dashboard.monitorCount }}
              </td>
            </ng-container>

            <ng-container hlmColumnDef="actions">
              <th *hlmHeaderCellDef hlm-header-cell></th>
              <td *hlmCellDef="let element" hlm-cell>
                <button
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
                      <a [routerLink]="'/t/' + element.id + '/edit'" hlmDropdownMenuItem>
                        <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPencilSquare" />
                        {{ 'general.edit' | transloco }}
                      </a>
                      @if (!element.personal) {
                        <button
                          (click)="teamsStore.delete(element.id)"
                          type="button"
                          hlmDropdownMenuItem
                          variant="destructive">
                          <ng-icon class="text-[length:--spacing(4)]" name="bootstrapTrashFill" />
                          {{ 'general.delete' | transloco }}
                        </button>
                      }
                    </hlm-dropdown-menu-group>
                  </hlm-dropdown-menu>
                </ng-template>
              </td>
            </ng-container>

            <tr *hlmHeaderRowDef="teamsStore.columnsToDisplay()" hlm-header-row></tr>
            @if (_showDeleted) {
              <tr *hlmRowDef="let row; columns: teamsStore.columnsToDisplay()" hlm-row></tr>
            } @else {
              <tr
                class="hover:cursor-pointer"
                *hlmRowDef="let row; columns: teamsStore.columnsToDisplay()"
                [routerLink]="'/t/' + row.id + '/edit'"
                hlm-row></tr>
            }
          </table>
        </div>
      </div>

      @if (teamsStore.hasNoResults()) {
        <pu-table-empty />
      }

      <pu-table-loading-bar [loading]="teamsStore.isPending()" />

      <hlm-paginator
        [class.hidden]="teamsStore.hasNoResults()"
        [pageSizeOptions]="[10, 20, 50, 100, 200]"
        [pageSize]="teamsStore.size()"
        [pageIndex]="teamsStore.page()"
        [length]="teamsStore.totalElements()"
        showFirstLastButtons />
    </div>
  `,
  styles: `
    @reference "#styles.css";

    .hlm-column-name {
      @apply w-80;
    }
    .hlm-column-personalUser-id {
      @apply w-32;
    }
    .hlm-column-actions {
      @apply w-16 text-end;
    }
  `,
  selector: 'pu-team-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Pattern,
    BackendImagePipe,
    TableEmpty,
    TableLoadingBar,
    RouterLink,
    StopPropagationDirective,
    TranslocoPipe,
    NgOptimizedImage,
    HlmPaginatorImports,
    HlmSortImports,
    HlmDataTableImports,
    NgIcon,
    HlmButtonImports,
    HlmBadgeImports,
    HlmDropdownMenuImports,
    HlmCheckboxImports,
    HlmTableContainer,
    HlmAvatarImports,
  ],
})
export class TeamTable {
  protected readonly teamsStore = inject(TeamsStore);

  showDeleted = input(false, {transform: booleanAttribute});

  private readonly paginator = viewChild.required(HlmPaginator);
  private readonly sort = viewChild.required(HlmSort);

  constructor() {
    this.teamsStore.setHlmPaginator(this.paginator);
    this.teamsStore.setHlmSort(this.sort);
  }

  protected readonly trackBy = trackBy;
}
