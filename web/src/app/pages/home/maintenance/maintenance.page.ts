import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute, Params, Router, RouterLink} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmAlertImports} from '@spartan-ng/helm/alert';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmEmptyImports} from '@spartan-ng/helm/empty';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';
import {HlmLabelImports} from '@spartan-ng/helm/label';
import {HlmSelectImports} from '@spartan-ng/helm/select';
import {injectQueryParams} from 'ngxtension/inject-query-params';
import {linkedQueryParam} from 'ngxtension/linked-query-param';

import {IsTeamAdmin} from '@app/directives';
import {SelectedTeamStore} from '@app/services';

import {MaintenanceTable} from './maintenance-table';
import {MaintenanceState} from './maintenance.types';
import {MaintenancesStore} from './maintenances.store';

const STATES: {value: MaintenanceState; label: string}[] = [
  {value: 'ACTIVE', label: 'maintenance.active'},
  {value: 'UPCOMING', label: 'maintenance.upcoming'},
  {value: 'COMPLETED', label: 'maintenance.completed'},
];
const DEFAULT_STATES = 'ACTIVE,UPCOMING';
/** Without a parameter the default states are shown, so nothing selected needs a value too */
const ALL_STATES = 'ALL';

@Component({
  template: `
    <div class="grid gap-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-3xl font-semibold">{{ 'general.maintenance' | transloco }}</h1>
        <a *isTeamAdmin hlmBtn routerLink="new">
          <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPlusCircle" />
          {{ 'maintenance.create' | transloco }}
        </a>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <label hlmLabel for="maintenance-states">{{ 'general.status' | transloco }}</label>
        <hlm-select-multiple [value]="states()" (valueChange)="setStates($event ?? [])">
          <hlm-select-trigger class="min-w-56" buttonId="maintenance-states">
            <hlm-select-placeholder>
              {{ 'maintenance.allStates' | transloco }}
            </hlm-select-placeholder>
            <ng-template hlmSelectValues>
              <hlm-select-values-content>
                @for (state of selectedStates(); track state.value) {
                  {{ state.label | transloco }}{{ $last ? '' : ',' }}
                }
              </hlm-select-values-content>
            </ng-template>
          </hlm-select-trigger>
          <hlm-select-content *hlmSelectPortal>
            <hlm-select-group>
              @for (state of allStates; track state.value) {
                <hlm-select-item [value]="state.value">
                  {{ state.label | transloco }}
                </hlm-select-item>
              }
            </hlm-select-group>
          </hlm-select-content>
        </hlm-select-multiple>

        <div class="w-72" hlmInputGroup>
          <div hlmInputGroupAddon>
            <ng-icon class="text-[length:--spacing(4)]" name="bootstrapSearch" />
          </div>
          <input
            [attr.aria-label]="'general.search' | transloco"
            [ngModel]="searchParam()"
            [placeholder]="'maintenance.searchPlaceholder' | transloco"
            (ngModelChange)="setSearch($event)"
            hlmInputGroupInput />
          @if (searchParam()) {
            <button (click)="setSearch('')" hlmInputGroupButton type="button">
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapXLg" />
              <span class="sr-only">{{ 'general.clear' | transloco }}</span>
            </button>
          }
        </div>
      </div>

      @if (maintenancesStore.error()) {
        <hlm-alert variant="destructive">
          <h4 hlmAlertTitle>{{ 'maintenance.error' | transloco }}</h4>
        </hlm-alert>
      } @else if (maintenancesStore.isEmpty()) {
        <div class="border border-dashed" hlmEmpty>
          <div hlmEmptyHeader>
            <div hlmEmptyMedia variant="icon">
              <ng-icon class="text-[length:--spacing(6)]" name="lucideCalendarClock" />
            </div>
            <div hlmEmptyTitle>{{ 'maintenance.empty' | transloco }}</div>
            <div hlmEmptyDescription>
              {{ (hasFilter() ? 'maintenance.emptyFiltered' : 'maintenance.hint') | transloco }}
            </div>
          </div>
          <div class="flex-row justify-center" hlmEmptyContent>
            @if (hasFilter()) {
              <button (click)="showAll()" type="button" hlmBtn variant="outline">
                {{ 'maintenance.showAll' | transloco }}
              </button>
            }
          </div>
        </div>
      } @else {
        <pu-maintenance-table />
      }
    </div>
  `,
  selector: 'pu-maintenance-page',
  providers: [MaintenancesStore],
  imports: [
    FormsModule,
    TranslocoPipe,
    IsTeamAdmin,
    MaintenanceTable,
    RouterLink,
    NgIcon,
    HlmAlertImports,
    HlmButtonImports,
    HlmEmptyImports,
    HlmInputGroupImports,
    HlmLabelImports,
    HlmSelectImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaintenancePage {
  protected readonly maintenancesStore = inject(MaintenancesStore);
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);

  protected readonly allStates = STATES;
  private readonly stateParam = injectQueryParams('filter.state');
  protected readonly selectedStates = computed(() => {
    const selected = (this.stateParam() ?? DEFAULT_STATES).split(',');
    return STATES.filter(({value}) => selected.includes(value));
  });
  protected readonly states = computed(() => this.selectedStates().map(({value}) => value));

  protected readonly searchParam = linkedQueryParam('filter.search', {
    stringify: (value) => value || null,
    replaceUrl: true,
  });
  private readonly pageParam = linkedQueryParam('page', {replaceUrl: true});
  private readonly search = computed(() => this.searchParam()?.trim() || undefined);

  protected readonly hasFilter = computed(
    () => !!this.search() || (this.states().length > 0 && this.states().length < STATES.length),
  );

  constructor() {
    const teamId = inject(SelectedTeamStore).selectedTeamId;
    this.maintenancesStore.load(
      computed(() => ({
        teamId: teamId(),
        states: this.states(),
        search: this.search(),
        ...this.maintenancesStore.pageable(),
      })),
    );
  }

  protected setStates(states: MaintenanceState[]) {
    const param = STATES.filter(({value}) => states.includes(value))
      .map(({value}) => value)
      .join(',');
    this.setFilter({'filter.state': param === DEFAULT_STATES ? null : param || ALL_STATES});
  }

  protected setSearch(search: string) {
    // Both are written in one navigation
    this.searchParam.set(search);
    this.pageParam.set(null);
  }

  protected showAll() {
    this.setFilter({'filter.state': ALL_STATES, 'filter.search': null});
  }

  private setFilter(queryParams: Params) {
    void this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParamsHandling: 'merge',
      // In one navigation, because the current page may not exist with the new filter
      queryParams: {...queryParams, page: null},
      replaceUrl: true,
    });
  }
}
