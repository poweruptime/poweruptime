import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';
import {RouterLink, RouterLinkActive} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmSidebarImports} from '@spartan-ng/helm/sidebar';

import {SelectedTeamStore} from '@app/services';

import {injectMonitorsPath} from './nav-main';

/** The pages of the team that is selected above */
@Component({
  template: `
    <hlm-sidebar-group>
      <div hlmSidebarGroupLabel>{{ 'general.team' | transloco }}</div>
      <ul hlmSidebarMenu>
        @for (item of items(); track item.path) {
          <li hlmSidebarMenuItem>
            @let label = item.label | transloco;
            <a
              #rla="routerLinkActive"
              [isActive]="rla.isActive"
              [routerLink]="['/t', teamId(), item.path]"
              [tooltip]="label"
              ariaCurrentWhenActive="page"
              hlmSidebarMenuButton
              routerLinkActive>
              <ng-icon [name]="item.icon" />
              <span>{{ label }}</span>
            </a>
          </li>
        }
      </ul>
    </hlm-sidebar-group>
  `,
  selector: 'nav-project-detail',
  imports: [HlmSidebarImports, NgIcon, RouterLink, RouterLinkActive, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavProjectDetail {
  private readonly selectedTeamStore = inject(SelectedTeamStore);
  private readonly monitorsPath = injectMonitorsPath();

  readonly teamId = input.required<string>();

  /**
   * t(general.monitors, general.statusPages, general.maintenance, general.notificationMethods, general.recycleBin,
   * team.settings.settings)
   * i(bootstrapActivity, bootstrapChatLeftQuote, lucideCalendarClock, bootstrapBell, bootstrapTrash3, bootstrapGearWide)
   */
  protected readonly items = computed(() => [
    {path: this.monitorsPath(), label: 'general.monitors', icon: 'bootstrapActivity'},
    {path: 'status-pages', label: 'general.statusPages', icon: 'bootstrapChatLeftQuote'},
    {path: 'maintenance', label: 'general.maintenance', icon: 'lucideCalendarClock'},
    {path: 'notification-methods', label: 'general.notificationMethods', icon: 'bootstrapBell'},
    ...(this.selectedTeamStore.selectedTeam()?.role === 'ADMIN'
      ? [
          {path: 'recycle-bin', label: 'general.recycleBin', icon: 'bootstrapTrash3'},
          {path: 'edit', label: 'team.settings.settings', icon: 'bootstrapGearWide'},
        ]
      : []),
  ]);
}
