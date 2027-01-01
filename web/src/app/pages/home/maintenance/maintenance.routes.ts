import {Routes} from '@angular/router';

import {unsavedChangesGuard} from '@app/form';

import {MaintenanceStore} from './maintenance.store';

export const ROUTES: Routes = [
  {
    path: 'new',
    data: {breadcrumb: 'maintenance.new'},
    canDeactivate: [unsavedChangesGuard],
    providers: [MaintenanceStore],
    loadComponent: () => import('./maintenance-edit.page').then((c) => c.MaintenanceEditPage),
  },
  {
    path: ':maintenanceId',
    canDeactivate: [unsavedChangesGuard],
    providers: [MaintenanceStore],
    loadComponent: () => import('./maintenance-edit.page').then((c) => c.MaintenanceEditPage),
  },
  {
    path: '',
    pathMatch: 'full',
    providers: [MaintenanceStore],
    loadComponent: () => import('./maintenance.page').then((c) => c.MaintenancePage),
  },
];
