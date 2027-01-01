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

export const ROUTES: Routes = [
  {
    path: 'edit',
    data: {breadcrumb: 'team.settings.settings'},
    loadChildren: () => import('./team/team-edit.routes').then((r) => r.ROUTES),
  },
  {
    path: 'notification-methods',
    data: {breadcrumb: 'general.notificationMethods'},
    providers: [NotificationMethodsStore],
    loadChildren: () =>
      import('./notification-methods/notification-methods.routes').then((r) => r.ROUTES),
  },
  {
    path: 'status-pages',
    data: {breadcrumb: 'general.statusPages'},
    providers: [StatusPagesStore],
    loadChildren: () => import('./status-pages/status-pages.routes').then((r) => r.ROUTES),
  },
  {
    path: 'maintenance',
    data: {breadcrumb: 'general.maintenance'},
    loadChildren: () => import('./maintenance/maintenance.routes').then((r) => r.ROUTES),
  },
  {
    path: 'recycle-bin',
    data: {breadcrumb: 'general.recycleBin'},
    loadChildren: () => import('./recycle-bin/recycle-bin.route').then((r) => r.ROUTES),
  },
  {
    path: 'm',
    data: {breadcrumb: 'general.monitors'},
    canActivate: [isDesktopGuard],
    loadComponent: () => import('./monitor/monitors.page').then((c) => c.MonitorsPage),
    loadChildren: () => import('./monitor/desktop-team-monitor.routes').then((r) => r.ROUTES),
  },
  {
    path: 'mm',
    data: {breadcrumb: 'general.monitors'},
    canActivate: [isMobileGuard],
    providers: [MonitorsStore, MonitorsDashboardStore, TagsStore],
    loadChildren: () => import('./monitor/mobile-team-monitor.routes').then((r) => r.ROUTES),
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
