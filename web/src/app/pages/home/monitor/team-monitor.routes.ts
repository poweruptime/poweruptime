import {Routes} from '@angular/router';

import {unsavedChangesGuard} from '@app/form';

import {MonitorDetailStore} from '../../../services';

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
    loadChildren: () => import('./monitor-detail.routes').then((r) => r.ROUTES),
  },
];
