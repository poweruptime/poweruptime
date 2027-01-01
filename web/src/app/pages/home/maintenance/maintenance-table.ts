import {LowerCasePipe} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, inject, viewChild} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {RouterLink} from '@angular/router';

import {map, timer} from 'rxjs';

import {HlmPaginator, HlmPaginatorImports} from '@dafnik/paginator';
import {HlmSort, HlmSortImports} from '@dafnik/sort';
import {HlmDataTableImports} from '@dafnik/table';
import {TranslocoPipe, TranslocoService} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmDropdownMenuImports} from '@spartan-ng/helm/dropdown-menu';
import {HlmTableContainer} from '@spartan-ng/helm/table';
import {HlmTooltipImports} from '@spartan-ng/helm/tooltip';
import {StopPropagationDirective} from 'dfx-helper';

import type {BackendType} from '@app/api';
import {TableLoadingBar} from '@app/components';
import {IsTeamAdmin, MonitorStatusBackground} from '@app/directives';
import {trackBy} from '@app/util';

import {htmlToText} from './html-to-text';
import {MaintenanceBadge} from './maintenance-badge';
import {dateTimeFormat, formatRelative} from './maintenance-time';
import {MaintenancesStore} from './maintenances.store';

@Component({
  template: `
    <div class="grid gap-2">
      <div class="overflow-hidden">
        <div hlmTableContainer>
          <table
            [dataSource]="rows()"
            [hlmSortActive]="maintenancesStore.sortBy()"
            [hlmSortDirection]="maintenancesStore.sortDirection()"
            [trackBy]="trackBy"
            hlm-data-table
            hlmSort>
            <ng-container hlmColumnDef="title">
              <th *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                {{ 'general.title' | transloco }}
              </th>
              <td *hlmCellDef="let element" hlm-cell>
                <div class="grid max-w-72 min-w-40 gap-0.5 xl:max-w-96">
                  <a
                    class="truncate font-medium hover:underline"
                    [routerLink]="element.id"
                    stopPropagation>
                    {{ element.title }}
                  </a>
                  @if (element.description; as description) {
                    <span class="text-muted-foreground truncate text-xs" [hlmTooltip]="description">
                      {{ description }}
                    </span>
                  }
                </div>
              </td>
            </ng-container>

            <ng-container hlmColumnDef="state">
              <th *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                {{ 'general.status' | transloco }}
              </th>
              <td *hlmCellDef="let element" hlm-cell>
                <pu-maintenance-badge [value]="element.state" />
              </td>
            </ng-container>

            <ng-container hlmColumnDef="startsAt">
              <th *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                {{ 'general.time' | transloco }}
              </th>
              <td class="whitespace-nowrap" *hlmCellDef="let element" hlm-cell>
                <div class="grid gap-0.5">
                  <span>{{ element.time }}</span>
                  <span class="text-muted-foreground text-xs">
                    @if (relativeTime(element); as relative) {
                      {{ relative.key | transloco: {time: relative.time} }}
                    } @else {
                      {{ 'maintenance.openEnded' | transloco }}
                    }
                  </span>
                </div>
              </td>
            </ng-container>

            <ng-container hlmColumnDef="monitors">
              <th *hlmHeaderCellDef hlm-header-cell>{{ 'general.monitors' | transloco }}</th>
              <td *hlmCellDef="let element" hlm-cell>
                @if (element.monitors[0]; as monitor) {
                  <div class="flex items-center gap-2">
                    <span
                      class="size-2 shrink-0 rounded-full"
                      [monitor-status-background]="monitor.status"
                      [hlmTooltip]="
                        'monitor.status.' + (monitor.status | lowercase) | transloco
                      "></span>
                    <span class="max-w-40 truncate">{{ monitor.name }}</span>
                    @if (element.monitors.length > 1) {
                      <span [hlmTooltip]="element.otherMonitors" hlmBadge variant="secondary">
                        +{{ element.monitors.length - 1 }}
                      </span>
                    }
                  </div>
                }
              </td>
            </ng-container>

            <ng-container hlmColumnDef="settings">
              <th *hlmHeaderCellDef hlm-header-cell>{{ 'general.settings' | transloco }}</th>
              <td *hlmCellDef="let element" hlm-cell>
                <div class="flex gap-1.5">
                  <pu-maintenance-badge [value]="element.visibility" />
                  <pu-maintenance-badge [value]="element.alertBehavior" />
                </div>
              </td>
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
                  <hlm-dropdown-menu class="w-60">
                    <hlm-dropdown-menu-label>
                      {{ 'general.options' | transloco }}
                    </hlm-dropdown-menu-label>

                    <hlm-dropdown-menu-group>
                      <a [routerLink]="element.id" hlmDropdownMenuItem>
                        @if (element.state === 'COMPLETED') {
                          <ng-icon class="text-[length:--spacing(4)]" name="bootstrapEye" />
                          {{ 'general.open' | transloco }}
                        } @else {
                          <ng-icon
                            class="text-[length:--spacing(4)]"
                            name="bootstrapPencilSquare" />
                          {{ 'general.edit' | transloco }}
                        }
                      </a>
                      @if (element.visibility === 'PUBLIC') {
                        <a
                          [queryParams]="{compose: true}"
                          [routerLink]="element.id"
                          hlmDropdownMenuItem>
                          <ng-icon class="text-[length:--spacing(4)]" name="lucideMegaphone" />
                          {{ 'maintenance.addUpdate' | transloco }}
                        </a>
                      }
                      @if (element.state === 'ACTIVE' && element.startedAt) {
                        <button
                          (click)="maintenancesStore.finish(element)"
                          type="button"
                          hlmDropdownMenuItem>
                          <ng-icon class="text-[length:--spacing(4)]" name="lucideCircleStop" />
                          {{ 'maintenance.finish' | transloco }}
                        </button>
                      }
                      <button
                        (click)="maintenancesStore.delete(element)"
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

            <tr *hlmHeaderRowDef="maintenancesStore.columnsToDisplay()" hlm-header-row></tr>
            <tr
              class="hover:cursor-pointer"
              *hlmRowDef="let element; columns: maintenancesStore.columnsToDisplay()"
              [routerLink]="element.id"
              hlm-row></tr>
          </table>
        </div>
      </div>

      <pu-table-loading-bar [loading]="maintenancesStore.isPending()" />

      <hlm-paginator
        [pageSizeOptions]="[10, 20, 50, 100, 200]"
        [pageSize]="maintenancesStore.size()"
        [pageIndex]="maintenancesStore.page()"
        [length]="maintenancesStore.totalElements()"
        showFirstLastButtons />
    </div>
  `,
  selector: 'pu-maintenance-table',
  imports: [
    LowerCasePipe,
    RouterLink,
    StopPropagationDirective,
    TranslocoPipe,
    TableLoadingBar,
    IsTeamAdmin,
    MonitorStatusBackground,
    MaintenanceBadge,
    HlmTableContainer,
    HlmDataTableImports,
    HlmSortImports,
    HlmPaginatorImports,
    HlmDropdownMenuImports,
    HlmButtonImports,
    HlmBadgeImports,
    HlmTooltipImports,
    NgIcon,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaintenanceTable {
  protected readonly maintenancesStore = inject(MaintenancesStore);
  private readonly translocoService = inject(TranslocoService);

  private readonly paginator = viewChild.required(HlmPaginator);
  private readonly sort = viewChild.required(HlmSort);

  private readonly locale = toSignal(this.translocoService.langChanges$, {
    initialValue: this.translocoService.getActiveLang(),
  });
  private readonly now = toSignal(timer(0, 30_000).pipe(map(() => Date.now())), {
    initialValue: Date.now(),
  });

  protected readonly rows = computed(() => {
    const format = dateTimeFormat(this.locale());
    return this.maintenancesStore.entities().map((maintenance) => {
      const {startsAt, endsAt, monitors, internalDescription, publicDescription} = maintenance;
      return {
        ...maintenance,
        // Descriptions contain HTML, only their text is shown here
        description: htmlToText(internalDescription) || htmlToText(publicDescription),
        time: endsAt
          ? format.formatRange(new Date(startsAt), new Date(endsAt))
          : format.format(new Date(startsAt)),
        otherMonitors: monitors
          .slice(1)
          .map(({name}) => name)
          .join(', '),
      };
    });
  });

  constructor() {
    this.maintenancesStore.setHlmPaginator(this.paginator);
    this.maintenancesStore.setHlmSort(this.sort);
  }

  /** What happens next, or when it ended. Undefined if it is active without a scheduled end. */
  protected relativeTime({state, startsAt, endsAt}: BackendType['MaintenanceResponse']) {
    const relative = (date: string) => formatRelative(date, this.locale(), this.now());
    if (state === 'UPCOMING') return {key: 'maintenance.startsIn', time: relative(startsAt)};
    if (!endsAt) return undefined;
    return {
      key: state === 'ACTIVE' ? 'maintenance.endsIn' : 'maintenance.endedAgo',
      time: relative(endsAt),
    };
  }

  protected readonly trackBy = trackBy;
}
