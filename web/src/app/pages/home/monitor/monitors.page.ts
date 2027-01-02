import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import {Router, RouterLink, RouterOutlet} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmButtonImports} from '@spartan-ng/helm/button';

import {TableEmpty} from '@app/components';
import {MonitorCardList, MonitorsEmpty, MonitorsFilter} from '@app/components/monitor';
import {TeamSelect} from '@app/components/team-select';
import {IsTeamAdmin} from '@app/directives';
import {
  InfiniteMonitorsStore,
  MonitorsDashboardStore,
  MonitorsSearchStore,
  TagsStore,
} from '@app/services';

@Component({
  template: `
    @let notSearchingNotPendingAndEmpty =
      !monitorsSearchStore.isSearching() &&
      !monitorsStore.isPending() &&
      monitorsStore.sortedEntities().length === 0;
    @if (notSearchingNotPendingAndEmpty) {
      <pu-monitors-empty [inTeam]="!!teamId()" />
    } @else {
      <div class="flex gap-4">
        <div
          class="flex h-[calc(100vh-90px)] flex-col gap-4"
          style="width: 21rem; min-width: 21rem;">
          <pu-monitors-filter
            [(search)]="monitorsSearchStore.searchFilter"
            [(selectedTags)]="monitorsSearchStore.tagsFilter"
            [(statuses)]="monitorsSearchStore.statusesFilter"
            [(types)]="monitorsSearchStore.typesFilter"
            [dashboard]="monitorsDashboardStore.dashboard()"
            [tags]="tagsStore.entities()">
            @if (teamId()) {
              <a *isTeamAdmin hlmBtn routerLink="new">{{ 'monitor.new' | transloco }}</a>
            } @else {
              <pu-team-select
                (teamIdChange)="router.navigate(['/', 't', $event, 'new-monitor'])"
                adminOnly>
                <button hlmBtn type="button">{{ 'monitor.new' | transloco }}</button>
              </pu-team-select>
            }
          </pu-monitors-filter>

          @if (monitorsSearchStore.isSearching()) {
            @if (monitorsSearchStore.hasNoResults()) {
              <pu-table-empty />
            } @else {
              <pu-monitor-card-list
                [entities]="monitorsSearchStore.entities()"
                [isPending]="monitorsSearchStore.isPending()"
                [showTeam]="!teamId()"
                (nextPage)="monitorsSearchStore.nextPage()" />
            }
          } @else {
            <pu-monitor-card-list
              [entities]="monitorsStore.sortedEntities()"
              [isPending]="monitorsStore.isPending()"
              [showTeam]="!teamId()"
              (nextPage)="monitorsStore.nextPage(teamId())" />
          }
        </div>
        <div
          class="h-[calc(100vh-90px)] grow overflow-x-hidden overflow-y-auto px-2 pb-4 [--sticky-bottom:--spacing(-4)]">
          <router-outlet />
        </div>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [MonitorsSearchStore, MonitorsDashboardStore, TagsStore],
  imports: [
    RouterOutlet,
    RouterLink,
    MonitorCardList,
    MonitorsFilter,
    TranslocoPipe,
    TeamSelect,
    IsTeamAdmin,
    MonitorsEmpty,
    TableEmpty,
    HlmButtonImports,
  ],
  selector: 'pu-monitors-page',
})
export class MonitorsPage {
  protected readonly router = inject(Router);
  protected readonly monitorsDashboardStore = inject(MonitorsDashboardStore);
  protected readonly monitorsStore = inject(InfiniteMonitorsStore);
  protected readonly monitorsSearchStore = inject(MonitorsSearchStore);
  protected readonly tagsStore = inject(TagsStore);

  readonly teamId = input<string | undefined>(undefined);

  private readonly filter = viewChild(MonitorsFilter);

  @HostListener('window:keydown.control.f', ['$event'])
  protected focusSearch(event: Event) {
    event.preventDefault();
    this.filter()?.focus();
  }

  constructor() {
    this.monitorsDashboardStore.loadByTeamId(this.teamId);

    this.monitorsStore.loadMonitorsByTeamId(
      computed(() => ({
        teamId: this.teamId(),
        page: this.monitorsStore.page(),
      })),
    );

    this.monitorsSearchStore.load(
      computed(() =>
        this.monitorsSearchStore.isSearching()
          ? {
              ...this.monitorsSearchStore.pageable(),
              teamId: this.teamId() ?? undefined,
              search: this.monitorsSearchStore.searchFilter() ?? undefined,
              statuses: this.monitorsSearchStore.statusesFilter() ?? undefined,
              types: this.monitorsSearchStore.typesFilter() ?? undefined,
              tags: this.monitorsSearchStore.tagsFilter() ?? undefined,
            }
          : undefined,
      ),
    );

    this.tagsStore.load(
      computed(() => ({
        teamId: this.teamId(),
        page: 0,
        size: 200,
      })),
    );
  }
}
