import {Routes} from '@angular/router';

import {isDesktopGuard} from '@app/guards/is-desktop.guard';
import {isMobileGuard} from '@app/guards/is-mobile.guard';
import {isSystemAdmin} from '@app/guards/is-system-admin.guard';
import {MonitorsDashboardStore, MonitorsStore, TagsStore} from '@app/services';
import {environment} from '@app/util';
import {NO_PRELOAD} from '@app/util/preload-pages';

import {ROUTES as INSTANCE_SETTINGS_ROUTES} from './instance-settings/instance-settings.routes';
import {ROUTES as MONITOR_DETAIL_ROUTES} from './monitor/monitor-detail.routes';
import {ROUTES as PROFILE_ROUTES} from './profile/profile.routes';
import {ROUTES as TEAM_ROUTES} from './team.routes';

/** The routes are one file, because every further file would wait for the one before. Only the pages load lazily. */
export const ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./home.layout').then((c) => c.HomeLayout),
    children: [
      {
        path: 'm',
        data: {breadcrumb: 'nav.allMonitors'},
        loadComponent: () => import('./monitor/monitors.page').then((c) => c.MonitorsPage),
        canActivate: [isDesktopGuard],
        children: [
          {
            path: ':monitorId',
            children: MONITOR_DETAIL_ROUTES,
          },
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./monitor/monitors-dashboard.page').then((c) => c.MonitorsDashboardPage),
          },
        ],
      },
      {
        path: 'mm',
        data: {breadcrumb: 'nav.allMonitors'},
        canActivate: [isMobileGuard],
        providers: [MonitorsStore, MonitorsDashboardStore, TagsStore],
        children: [
          {
            path: ':monitorId',
            children: MONITOR_DETAIL_ROUTES,
          },
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./monitor/mobile-monitors-dashboard.page').then(
                (c) => c.MobileMonitorsDashboardPage,
              ),
          },
        ],
      },
      {
        path: 'settings',
        canActivate: [isSystemAdmin],
        data: {
          breadcrumb: 'nav.instanceSettings',
        },
        children: INSTANCE_SETTINGS_ROUTES,
      },
      {
        path: 'profile',
        data: {breadcrumb: 'profile.settings'},
        children: PROFILE_ROUTES,
      },
      {
        path: 'dev',
        data: NO_PRELOAD,
        canActivate: [() => environment.channel === 'dev'],
        loadComponent: () => import('./dev.page').then((c) => c.DevPage),
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'm',
      },
    ],
  },
  {
    path: 't',
    children: TEAM_ROUTES,
  },
];
