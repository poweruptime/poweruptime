import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {RouterLink} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmSidebarImports} from '@spartan-ng/helm/sidebar';

import {Pattern} from '@app/directives';
import {SelectedTeamStore} from '@app/services';

import {injectMonitorsPath} from './nav-main';

/** Goes back to the teams that were opened before. The pages of the current one are above. */
@Component({
  template: `
    @if (teams().length > 0) {
      <hlm-sidebar-group class="group-data-[collapsible=icon]:hidden">
        <div hlmSidebarGroupLabel>{{ 'nav.recentTeams' | transloco }}</div>
        <ul hlmSidebarMenu>
          @for (team of teams(); track team.id) {
            <li hlmSidebarMenuItem>
              <a [routerLink]="['/t', team.id, monitorsPath()]" hlmSidebarMenuButton>
                <span
                  class="size-4 shrink-0 rounded-sm"
                  [pu-pattern]="team.id"
                  aria-hidden="true"></span>
                <span class="truncate">{{ team.name }}</span>
              </a>
              <button
                [attr.aria-label]="'nav.forgetTeam' | transloco: {name: team.name}"
                (click)="selectedTeamStore.removeSelectedTeam(team.id)"
                type="button"
                hlmSidebarMenuAction
                showOnHover>
                <ng-icon name="lucideX" />
              </button>
            </li>
          }
        </ul>
      </hlm-sidebar-group>
    }
  `,
  selector: 'nav-teams',
  imports: [HlmSidebarImports, NgIcon, RouterLink, TranslocoPipe, Pattern],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavTeams {
  protected readonly monitorsPath = injectMonitorsPath();
  protected readonly selectedTeamStore = inject(SelectedTeamStore);

  protected readonly teams = computed(() =>
    this.selectedTeamStore
      .onceSelectedTeams()
      .filter((it) => it.id !== this.selectedTeamStore.selectedTeamId())
      .slice(0, 5),
  );
}
