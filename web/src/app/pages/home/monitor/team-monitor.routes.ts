import {Routes} from '@angular/router';

import {unsavedChangesGuard} from '@app/form';

import {MonitorDetailStore} from '../../../services';
import {ROUTES as MONITOR_DETAIL_ROUTES} from './monitor-detail.routes';

export const ROUTES: Routes = [
  {
    path: 'new',
    data: {breadcrumb: 'monitor.new'},
    canDeactivate: [unsavedChangesGuard],
    providers: [MonitorDetailStore],
    loadComponent: () => import('./monitor-edit.page').then((c) => c.MonitorEditPage),
  },
  {
    path: ':monitorId',
    children: MONITOR_DETAIL_ROUTES,
  },
];
