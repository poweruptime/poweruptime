import {ChangeDetectionStrategy, Component, inject, input, viewChild} from '@angular/core';
import {RouterLink} from '@angular/router';

import {HlmPaginator, HlmPaginatorImports} from '@dafnik/paginator';
import {HlmDataTableImports} from '@dafnik/table';
import {TranslocoPipe} from '@jsverse/transloco';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';
import {HlmTableContainer} from '@spartan-ng/helm/table';

import {MonitorCheckerDataValueLabelPipe} from '@app/pipes';
import {LastCheckResultsStore, MonitorsStore} from '@app/services';
import {trackBy} from '@app/util';

import {TableEmpty, TableLoadingBar} from '../';
import {MonitorStatus} from './monitor-status';
import {UptimeBars} from './uptime-timeline';

@Component({
  template: `
    <div class="grid gap-2">
      <div class="overflow-hidden">
        <div hlmTableContainer>
          <table [dataSource]="monitorsStore.entities()" [trackBy]="trackBy" hlm-data-table>
            <ng-container hlmColumnDef="name">
              <th *hlmHeaderCellDef hlm-header-cell>
                {{ 'general.name' | transloco }}
              </th>
              <td class="w-full max-w-0" *hlmCellDef="let element" hlm-cell>
                @let results = checkResultsStore.resultsMap().get(element.id) ?? [];
                <div class="grid gap-1">
                  <span class="truncate font-medium">{{ element.name }}</span>
                  @if (checkResultsStore.loading().has(element.id) && results.length === 0) {
                    <hlm-skeleton class="h-4 w-full" />
                  } @else {
                    <pu-uptime-bars class="h-4" [checkResults]="results" />
                  }
                  <span class="text-muted-foreground truncate text-xs tabular-nums">
                    {{ element.type | monitorCheckerDataValueLabel | transloco }}
                    @let pingMs = results[0]?.pingMs ?? null;
                    @if (pingMs !== null) {
                      · {{ pingMs }} ms
                    }
                    @if (!teamId()) {
                      · {{ element.team.name }}
                    }
                  </span>
                </div>
              </td>
            </ng-container>

            <ng-container hlmColumnDef="status">
              <th *hlmHeaderCellDef hlm-header-cell>
                {{ 'general.status' | transloco }}
              </th>
              <td *hlmCellDef="let element" hlm-cell>
                <pu-monitor-status [status]="element.status" [uptime]="element.oneDayUptime" />
              </td>
            </ng-container>

            <tr *hlmHeaderRowDef="monitorsStore.columnsToDisplay()" hlm-header-row></tr>

            <tr
              *hlmRowDef="let element; columns: monitorsStore.columnsToDisplay()"
              [routerLink]="teamId() ? '/t/' + element.team.id + '/m/' + element.id : element.id"
              hlm-row></tr>
          </table>
        </div>
      </div>

      <pu-table-loading-bar [loading]="monitorsStore.isPending()" />
      @if (monitorsStore.hasNoResults()) {
        <pu-table-empty />
      }

      <hlm-paginator
        [pageSizeOptions]="[10, 20, 50, 100, 200]"
        [pageSize]="monitorsStore.size()"
        [pageIndex]="monitorsStore.page()"
        [length]="monitorsStore.totalElements()"
        showFirstLastButtons />
    </div>
  `,
  selector: 'pu-monitor-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    TableLoadingBar,
    TranslocoPipe,
    UptimeBars,
    TableEmpty,
    MonitorCheckerDataValueLabelPipe,
    MonitorStatus,
    HlmSkeletonImports,
    HlmTableContainer,
    HlmDataTableImports,
    HlmPaginatorImports,
  ],
})
export class MonitorTable {
  protected readonly monitorsStore = inject(MonitorsStore);
  protected readonly checkResultsStore = inject(LastCheckResultsStore);

  readonly teamId = input<string>();

  private readonly paginator = viewChild.required(HlmPaginator);

  constructor() {
    this.monitorsStore.setHlmPaginator(this.paginator);

    this.monitorsStore.setColumnsToDisplay(['name', 'status']);
  }

  protected readonly trackBy = trackBy;
}
