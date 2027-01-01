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

import {RelativeTimeWithTooltip} from '@app/pipes';
import {NotificationsStore} from '@app/services';
import {trackBy} from '@app/util';

import {TableEmpty} from '../../table-empty';
import {TableLoadingBar} from '../../table-loading-bar';
import {MonitorStatus} from '../monitor-status';

@Component({
  template: `
    <div class="grid gap-2">
      <div class="overflow-hidden">
        <div hlmTableContainer>
          <table
            [dataSource]="notificationsStore.entities()"
            [hlmSortActive]="notificationsStore.sortBy()"
            [hlmSortDirection]="notificationsStore.sortDirection()"
            [trackBy]="trackBy"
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

            <ng-container hlmColumnDef="title">
              <th *hlmHeaderCellDef hlm-header-cell>{{ 'general.title' | transloco }}</th>
              <td class="w-full max-w-0" *hlmCellDef="let element" hlm-cell>
                <div class="grid">
                  @if (!monitorId()) {
                    <span class="truncate font-medium md:hidden">{{ element.monitor.name }}</span>
                  }
                  <span class="truncate">{{ element.title }}</span>
                  <pu-relative-time
                    class="text-muted-foreground text-xs md:hidden"
                    [value]="element.createdAt"
                    format="yyyy.MM.dd HH:mm:ss" />
                </div>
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

            <ng-container hlmColumnDef="actions">
              <th class="w-12" *hlmHeaderCellDef hlm-header-cell></th>
              <td class="text-end" *hlmCellDef="let element" hlm-cell>
                <a
                  [attr.aria-label]="'notification.detail.openCheckResult' | transloco"
                  [hlmTooltip]="'notification.detail.openCheckResult' | transloco"
                  [routerLink]="
                    (monitorId() ? '' : element.monitor.id + '/') +
                    'c/' +
                    element.checkResultId +
                    '/logs'
                  "
                  hlmBtn
                  position="left"
                  size="icon"
                  stopPropagation
                  variant="ghost">
                  <ng-icon class="text-[length:--spacing(4)]" name="bootstrapCrosshair" />
                </a>
              </td>
            </ng-container>

            <tr *hlmHeaderRowDef="notificationsStore.columnsToDisplay()" hlm-header-row></tr>
            <tr
              *hlmRowDef="let element; columns: notificationsStore.columnsToDisplay()"
              [routerLink]="(monitorId() ? '' : element.monitor.id + '/') + 'n/' + element.id"
              hlm-row
              queryParamsHandling="merge"></tr>
          </table>
        </div>
      </div>

      <pu-table-loading-bar [loading]="notificationsStore.isPending()" />
      @if (notificationsStore.hasNoResults()) {
        <pu-table-empty />
      }

      <hlm-paginator
        [pageSizeOptions]="[10, 20, 50, 100, 200]"
        [pageSize]="notificationsStore.size()"
        [pageIndex]="notificationsStore.page()"
        [length]="notificationsStore.totalElements()"
        showFirstLastButtons />
    </div>
  `,
  selector: 'pu-notification-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    TableEmpty,
    RouterLink,
    TableLoadingBar,
    TranslocoPipe,
    RelativeTimeWithTooltip,
    MonitorStatus,
    StopPropagationDirective,
    HlmPaginator,
    HlmTableContainer,
    HlmSortImports,
    HlmDataTableImports,
    HlmButtonImports,
    HlmTooltipImports,
    NgIcon,
  ],
})
export class NotificationTable {
  readonly notificationsStore = inject(NotificationsStore);

  readonly monitorId = input<string>();

  private readonly paginator = viewChild.required(HlmPaginator);
  private readonly sort = viewChild.required(HlmSort);

  constructor() {
    this.notificationsStore.setHlmPaginator(this.paginator);
    this.notificationsStore.setHlmSort(this.sort);
    this.notificationsStore.setColumnsToDisplay(
      computed(() => [
        'status',
        ...(this.monitorId() ? [] : ['monitor']),
        'title',
        'createdAt',
        'actions',
      ]),
    );
  }

  protected readonly trackBy = trackBy;
}
