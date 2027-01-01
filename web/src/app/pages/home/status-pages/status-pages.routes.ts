import {Routes} from '@angular/router';

import {unsavedChangesGuard} from '@app/form';

export const ROUTES: Routes = [
  {
    path: 'new',
    data: {breadcrumb: 'statusPage.edit.create'},
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./status-page-edit.page').then((c) => c.StatusPageEditPage),
  },
  {
    path: ':statusPageId',
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./status-page-edit.page').then((c) => c.StatusPageEditPage),
  },
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./status-pages.page').then((c) => c.StatusPagesPage),
  },
];
