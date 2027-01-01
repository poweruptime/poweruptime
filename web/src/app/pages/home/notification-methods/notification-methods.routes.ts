import {Routes} from '@angular/router';

import {unsavedChangesGuard} from '@app/form';

export const ROUTES: Routes = [
  {
    path: 'new',
    data: {breadcrumb: 'notificationMethod.edit.create'},
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () =>
      import('./notification-method-edit.page').then((c) => c.NotificationMethodEditPage),
  },
  {
    path: ':notificationMethodId',
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () =>
      import('./notification-method-edit.page').then((c) => c.NotificationMethodEditPage),
  },
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./notification-methods.page').then((c) => c.NotificationMethodsPage),
  },
];
