import {ChangeDetectionStrategy, Component, computed, inject, viewChild} from '@angular/core';

import {HlmPaginator, HlmPaginatorImports} from '@dafnik/paginator';
import {HlmSort, HlmSortImports} from '@dafnik/sort';
import {HlmDataTableImports} from '@dafnik/table';
import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmCheckbox} from '@spartan-ng/helm/checkbox';
import {HlmTableContainer} from '@spartan-ng/helm/table';

import {TableLoadingBar} from '@app/components';
import {SettingsCard} from '@app/components/settings';
import {RelativeTimeWithTooltip} from '@app/pipes';
import {SessionsStore} from '@app/services';
import {trackBy} from '@app/util';

@Component({
  template: `
    <pu-settings-card
      [title]="'general.sessions' | transloco"
      [description]="'profile.sessions.description' | transloco"
      icon="bootstrapLaptop">
      <button
        [disabled]="!sessionsStore.hasValue()"
        (click)="sessionsStore.deleteSelection()"
        action
        hlmBtn
        size="sm"
        type="button"
        variant="outline">
        <ng-icon class="text-[length:--spacing(4)]" name="lucideLogOut" />
        {{ 'profile.sessions.signOutSelection' | transloco }}
      </button>

      <div class="grid gap-2">
        <div class="overflow-hidden">
          <div hlmTableContainer>
            <table
              [dataSource]="sessionsStore.entities()"
              [hlmSortActive]="sessionsStore.sortBy()"
              [hlmSortDirection]="sessionsStore.sortDirection()"
              [trackBy]="trackBy"
              hlm-data-table
              hlmSort>
              <!-- Checkbox Column -->
              <ng-container hlmColumnDef="select">
                <th *hlmHeaderCellDef hlm-header-cell>
                  <hlm-checkbox
                    [aria-label]="'profile.sessions.selectAll' | transloco"
                    [checked]="sessionsStore.isAllSelected()"
                    [indeterminate]="sessionsStore.hasValue() && !sessionsStore.isAllSelected()"
                    (checkedChange)="sessionsStore.toggleAll()" />
                </th>
                <td *hlmCellDef="let row" hlm-cell>
                  <hlm-checkbox
                    [aria-label]="'profile.sessions.select' | transloco: {name: row.description}"
                    [checked]="sessionsStore.isSelected(row)"
                    (checkedChange)="sessionsStore.toggle(row)" />
                </td>
              </ng-container>

              <ng-container hlmColumnDef="description">
                <th *hlmHeaderCellDef hlm-header-cell>
                  {{ 'profile.sessions.device' | transloco }}
                </th>
                <td class="whitespace-nowrap" *hlmCellDef="let element" hlm-cell>
                  {{ element.description }}
                </td>
              </ng-container>

              <ng-container hlmColumnDef="updatedAt">
                <th class="whitespace-nowrap" *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                  {{ 'profile.sessions.lastUsed' | transloco }}
                </th>
                <td class="whitespace-nowrap" *hlmCellDef="let element" hlm-cell>
                  <pu-relative-time [value]="element.updatedAt" format="yyyy.MM.dd HH:mm:ss" />
                </td>
              </ng-container>

              <ng-container hlmColumnDef="createdAt">
                <th class="whitespace-nowrap" *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                  {{ 'general.createdAt' | transloco }}
                </th>
                <td class="whitespace-nowrap" *hlmCellDef="let element" hlm-cell>
                  <pu-relative-time [value]="element.createdAt" format="yyyy.MM.dd HH:mm:ss" />
                </td>
              </ng-container>

              <tr *hlmHeaderRowDef="sessionsStore.columnsToDisplay()" hlm-header-row></tr>
              <tr *hlmRowDef="let row; columns: sessionsStore.columnsToDisplay()" hlm-row></tr>
            </table>
          </div>
        </div>

        <pu-table-loading-bar [loading]="sessionsStore.isPending()" />

        <hlm-paginator
          [pageSizeOptions]="[10, 20, 50, 100, 200]"
          [pageSize]="sessionsStore.size()"
          [pageIndex]="sessionsStore.page()"
          [length]="sessionsStore.totalElements()"
          showFirstLastButtons />
      </div>
    </pu-settings-card>
  `,
  selector: 'pu-profile-session-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [SessionsStore],
  imports: [
    TableLoadingBar,
    RelativeTimeWithTooltip,
    SettingsCard,
    TranslocoPipe,
    HlmTableContainer,
    HlmDataTableImports,
    HlmSortImports,
    HlmPaginatorImports,
    HlmCheckbox,
    HlmButtonImports,
    NgIcon,
  ],
})
export class ProfileSessionTable {
  protected readonly trackBy = trackBy;

  protected readonly sessionsStore = inject(SessionsStore);

  private readonly paginator = viewChild.required(HlmPaginator);
  private readonly sort = viewChild.required(HlmSort);

  constructor() {
    this.sessionsStore.setHlmPaginator(this.paginator);
    this.sessionsStore.setHlmSort(this.sort);

    this.sessionsStore.load(
      computed(() => ({
        userId: undefined,
        ...this.sessionsStore.pageable(),
      })),
    );
  }
}
