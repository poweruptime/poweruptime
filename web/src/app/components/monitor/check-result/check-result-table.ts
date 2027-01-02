import {DatePipe} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import {RouterLink} from '@angular/router';

import {HlmPaginator} from '@dafnik/paginator';
import {HlmSort, HlmSortImports} from '@dafnik/sort';
import {HlmDataTableImports} from '@dafnik/table';
import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmTableContainer} from '@spartan-ng/helm/table';
import {HlmTooltipImports} from '@spartan-ng/helm/tooltip';
import {StopPropagationDirective} from 'dfx-helper';

import {TableEmpty, TableLoadingBar} from '@app/components';
import {DurationPipe, RelativeTimeWithTooltip} from '@app/pipes';
import {CheckResultsStore} from '@app/services';
import {trackBy} from '@app/util';

import {MonitorStatus} from '../monitor-status';

@Component({
  template: `
    <div class="grid gap-2">
      <div class="overflow-hidden">
        <div hlmTableContainer>
          <table
            [dataSource]="checkResultsStore.entities()"
            [trackBy]="trackBy"
            [hlmSortActive]="checkResultsStore.sortBy()"
            [hlmSortDirection]="checkResultsStore.sortDirection()"
            hlm-data-table
            hlmSort>
            <ng-container hlmColumnDef="monitor">
              <th class="max-md:hidden" *hlmHeaderCellDef hlm-header-cell>
                {{ 'general.monitor' | transloco }}
              </th>
              <td class="max-w-64 truncate max-md:hidden" *hlmCellDef="let element" hlm-cell>
                <a
                  class="font-medium underline-offset-4 hover:underline"
                  [routerLink]="element.monitor.id"
                  stopPropagation>
                  {{ element.monitor.name }}
                </a>
              </td>
            </ng-container>

            <ng-container hlmColumnDef="status">
              <th *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                {{ 'general.status' | transloco }}
              </th>
              <td *hlmCellDef="let element" hlm-cell>
                <pu-monitor-status [status]="element.status" />
              </td>
            </ng-container>

            <ng-container hlmColumnDef="createdAt">
              <th
                class="w-44 whitespace-nowrap max-md:hidden"
                *hlmHeaderCellDef
                hlm-header-cell
                hlm-sort-header>
                {{ 'general.time' | transloco }}
              </th>
              <td class="whitespace-nowrap max-md:hidden" *hlmCellDef="let element" hlm-cell>
                <div class="grid">
                  <pu-relative-time [value]="element.createdAt" format="yyyy.MM.dd HH:mm:ss" />
                  <span class="text-muted-foreground text-xs tabular-nums">
                    {{ element.createdAt | date: 'dd.MM.yyyy HH:mm' }}
                  </span>
                </div>
              </td>
            </ng-container>

            <ng-container hlmColumnDef="title">
              <th *hlmHeaderCellDef hlm-header-cell>{{ 'general.title' | transloco }}</th>
              <td class="w-full max-w-0" *hlmCellDef="let element" hlm-cell>
                <div class="grid">
                  @if (!monitorId()) {
                    <span class="truncate font-medium md:hidden">{{ element.monitor.name }}</span>
                  }
                  <span class="truncate">{{ element.title }}</span>
                  @if (element.message && element.message !== element.title) {
                    <span class="text-muted-foreground truncate text-xs">
                      {{ element.message }}
                    </span>
                  }
                  <span class="text-muted-foreground text-xs tabular-nums md:hidden">
                    <pu-relative-time [value]="element.createdAt" format="yyyy.MM.dd HH:mm:ss" />
                    @let duration = hasDurations() ? durations().get(element.id) : undefined;
                    @if (duration !== undefined) {
                      · {{ duration | duration }}
                    } @else if (
                      checkResultsStore.showDuplicates() && element.pingMs !== undefined
                    ) {
                      · {{ element.pingMs }} ms
                    }
                  </span>
                </div>
              </td>
            </ng-container>

            <ng-container hlmColumnDef="ping">
              <th class="w-24 text-end max-md:hidden" *hlmHeaderCellDef hlm-header-cell>
                {{ 'general.ping' | transloco }}
              </th>
              <td
                class="text-end whitespace-nowrap tabular-nums max-md:hidden"
                *hlmCellDef="let element"
                hlm-cell>
                {{ element.pingMs === undefined ? '–' : element.pingMs + ' ms' }}
              </td>
            </ng-container>

            <ng-container hlmColumnDef="duration">
              <th class="w-28 text-end max-md:hidden" *hlmHeaderCellDef hlm-header-cell>
                {{ 'checkResult.list.duration' | transloco }}
              </th>
              <td
                class="text-end whitespace-nowrap tabular-nums max-md:hidden"
                *hlmCellDef="let element"
                hlm-cell>
                @let duration = durations().get(element.id);
                {{ duration === undefined ? '–' : (duration | duration) }}
              </td>
            </ng-container>

            <ng-container hlmColumnDef="actions">
              <th class="w-12" *hlmHeaderCellDef hlm-header-cell></th>
              <td class="text-end" *hlmCellDef="let element" hlm-cell>
                <a
                  [attr.aria-label]="'checkResult.list.action.view' | transloco"
                  [hlmTooltip]="'checkResult.list.action.view' | transloco"
                  [routerLink]="
                    (monitorId() ? '' : element.monitor.id + '/') + 'c/' + element.id + '/logs'
                  "
                  hlmBtn
                  position="left"
                  size="icon"
                  stopPropagation
                  target="_blank"
                  variant="ghost">
                  <ng-icon class="text-[length:--spacing(4)]" name="bootstrapBoxArrowUpRight" />
                </a>
              </td>
            </ng-container>

            <tr *hlmHeaderRowDef="checkResultsStore.columnsToDisplay()" hlm-header-row></tr>
            <tr
              *hlmRowDef="let element; columns: checkResultsStore.columnsToDisplay()"
              [routerLink]="
                (monitorId() ? '' : element.monitor.id + '/') + 'c/' + element.id + '/logs'
              "
              hlm-row
              queryParamsHandling="merge"></tr>
          </table>
        </div>
      </div>

      <pu-table-loading-bar [loading]="checkResultsStore.isPending()" />
      @if (checkResultsStore.hasNoResults()) {
        <pu-table-empty />
      }

      <hlm-paginator
        [pageSizeOptions]="[10, 20, 50, 100, 200]"
        [pageSize]="checkResultsStore.size()"
        [pageIndex]="checkResultsStore.page()"
        [length]="checkResultsStore.totalElements()"
        showFirstLastButtons />
    </div>
  `,
  selector: 'pu-check-result-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    DurationPipe,
    TableEmpty,
    RouterLink,
    TableLoadingBar,
    RelativeTimeWithTooltip,
    StopPropagationDirective,
    TranslocoPipe,
    MonitorStatus,
    HlmPaginator,
    HlmTableContainer,
    HlmDataTableImports,
    HlmSortImports,
    HlmButtonImports,
    NgIcon,
    HlmTooltipImports,
  ],
})
export class CheckResultTable {
  readonly checkResultsStore = inject(CheckResultsStore);

  readonly monitorId = input<string>();

  /** Rows are the status changes of one monitor without gaps, so each status lasts until the row above */
  protected readonly hasDurations = computed(
    () =>
      !!this.monitorId() &&
      !this.checkResultsStore.showDuplicates() &&
      !this.filtered() &&
      this.checkResultsStore.sortBy() === 'createdAt' &&
      this.checkResultsStore.sortDirection() === 'desc',
  );
  /** Whether filters hide some of the status changes */
  readonly filtered = input(false);

  protected readonly durations = computed(() => {
    const results = this.checkResultsStore.entities();
    const isFirstPage = this.checkResultsStore.shownPage() === 0;
    return new Map(
      results.map(({id, createdAt}, index) => {
        const next = results[index - 1]?.createdAt;
        const end = next ? Date.parse(next) : isFirstPage ? Date.now() : undefined;
        return [id, end && end - Date.parse(createdAt)];
      }),
    );
  });

  private readonly paginator = viewChild.required(HlmPaginator);
  private readonly sort = viewChild.required(HlmSort);

  constructor() {
    this.checkResultsStore.setHlmPaginator(this.paginator);
    this.checkResultsStore.setHlmSort(this.sort);
    this.checkResultsStore.setColumnsToDisplay(
      computed(() => [
        'status',
        ...(this.monitorId() ? [] : ['monitor']),
        'title',
        ...(this.hasDurations() ? ['duration'] : []),
        ...(this.checkResultsStore.showDuplicates() ? ['ping'] : []),
        'createdAt',
        'actions',
      ]),
    );
  }

  protected readonly trackBy = trackBy;
}
