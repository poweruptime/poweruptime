import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {RouterLink, RouterLinkActive} from '@angular/router';

import {BreakpointObserver} from '@angular/cdk/layout';

import {map} from 'rxjs';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmSidebarImports} from '@spartan-ng/helm/sidebar';

import {isMobileBreakpoints} from '@app/services/util';

/** The path of the monitors, smaller windows have their own pages */
export const injectMonitorsPath = () =>
  toSignal(
    inject(BreakpointObserver)
      .observe(isMobileBreakpoints)
      .pipe(map((it) => (it.matches ? 'mm' : 'm'))),
    {initialValue: 'm'},
  );

/** Everything that is not limited to the selected team */
@Component({
  template: `
    <hlm-sidebar-group>
      <div hlmSidebarGroupLabel>{{ 'nav.allTeams' | transloco }}</div>
      <ul hlmSidebarMenu>
        <li hlmSidebarMenuItem>
          @let allMonitors = 'nav.allMonitors' | transloco;
          <a
            #rlaPersonal="routerLinkActive"
            [isActive]="rlaPersonal.isActive"
            [routerLink]="'/' + monitorsPath()"
            [tooltip]="allMonitors"
            ariaCurrentWhenActive="page"
            hlmSidebarMenuButton
            routerLinkActive>
            <ng-icon name="bootstrapLightning" />
            <span>{{ allMonitors }}</span>
          </a>
        </li>
        <li hlmSidebarMenuItem>
          @let teams = 'general.teams' | transloco;
          <a
            #rlaTeams="routerLinkActive"
            [routerLinkActiveOptions]="{exact: true}"
            [isActive]="rlaTeams.isActive"
            [tooltip]="teams"
            ariaCurrentWhenActive="page"
            hlmSidebarMenuButton
            routerLinkActive
            routerLink="/t">
            <ng-icon name="bootstrapPeople" />
            <span>{{ teams }}</span>
          </a>
        </li>
      </ul>
    </hlm-sidebar-group>
  `,
  selector: 'nav-main',
  imports: [HlmSidebarImports, NgIcon, RouterLink, RouterLinkActive, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavMain {
  protected readonly monitorsPath = injectMonitorsPath();
}
