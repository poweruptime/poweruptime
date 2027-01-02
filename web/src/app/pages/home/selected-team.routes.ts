import {Routes} from '@angular/router';

import {unsavedChangesGuard} from '@app/form';
import {isDesktopGuard} from '@app/guards/is-desktop.guard';
import {isMobileGuard} from '@app/guards/is-mobile.guard';
import {
  MonitorDetailStore,
  MonitorsDashboardStore,
  MonitorsStore,
  NotificationMethodsStore,
  StatusPagesStore,
  TagsStore,
} from '@app/services';

import {ROUTES as MAINTENANCE_ROUTES} from './maintenance/maintenance.routes';
import {ROUTES as DESKTOP_TEAM_MONITOR_ROUTES} from './monitor/desktop-team-monitor.routes';
import {ROUTES as MOBILE_TEAM_MONITOR_ROUTES} from './monitor/mobile-team-monitor.routes';
import {ROUTES as NOTIFICATION_METHODS_ROUTES} from './notification-methods/notification-methods.routes';
import {ROUTES as RECYCLE_BIN_ROUTES} from './recycle-bin/recycle-bin.route';
import {ROUTES as STATUS_PAGES_ROUTES} from './status-pages/status-pages.routes';
import {ROUTES as TEAM_EDIT_ROUTES} from './team/team-edit.routes';

export const ROUTES: Routes = [
  {
    path: 'edit',
    data: {breadcrumb: 'team.settings.settings'},
    children: TEAM_EDIT_ROUTES,
  },
  {
    path: 'notification-methods',
    data: {breadcrumb: 'general.notificationMethods'},
    providers: [NotificationMethodsStore],
    children: NOTIFICATION_METHODS_ROUTES,
  },
  {
    path: 'status-pages',
    data: {breadcrumb: 'general.statusPages'},
    providers: [StatusPagesStore],
    children: STATUS_PAGES_ROUTES,
  },
  {
    path: 'maintenance',
    data: {breadcrumb: 'general.maintenance'},
    children: MAINTENANCE_ROUTES,
  },
  {
    path: 'recycle-bin',
    data: {breadcrumb: 'general.recycleBin'},
    children: RECYCLE_BIN_ROUTES,
  },
  {
    path: 'm',
    data: {breadcrumb: 'general.monitors'},
    canActivate: [isDesktopGuard],
    loadComponent: () => import('./monitor/monitors.page').then((c) => c.MonitorsPage),
    children: DESKTOP_TEAM_MONITOR_ROUTES,
  },
  {
    path: 'mm',
    data: {breadcrumb: 'general.monitors'},
    canActivate: [isMobileGuard],
    providers: [MonitorsStore, MonitorsDashboardStore, TagsStore],
    children: MOBILE_TEAM_MONITOR_ROUTES,
  },
  {
    path: 'new-monitor',
    data: {breadcrumb: 'monitor.new'},
    canDeactivate: [unsavedChangesGuard],
    providers: [MonitorDetailStore],
    loadComponent: () => import('./monitor/monitor-edit.page').then((c) => c.MonitorEditPage),
  },
  {
    path: '**',
    redirectTo: 'm',
  },
];
