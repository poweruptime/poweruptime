import {Routes} from '@angular/router';

import {unsavedChangesGuard} from '@app/form';

export const ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./instance-settings.layout').then((c) => c.InstanceSettingsLayout),
    children: [
      {
        path: 'overview',
        data: {breadcrumb: 'general.general'},
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./instance-settings-overview.page').then((c) => c.InstanceSettingsOverviewPage),
      },
      {
        path: 'info',
        data: {breadcrumb: 'instanceSettings.info'},
        loadComponent: () =>
          import('./instance-settings-info.page').then((c) => c.InstanceSettingsInfoPage),
      },
      {
        path: 'users',
        data: {breadcrumb: 'general.users'},
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./instance-settings-users.page').then((c) => c.InstanceSettingsUsersPage),
          },
          {
            path: 'new',
            data: {breadcrumb: 'instanceSettings.inviteUser'},
            canDeactivate: [unsavedChangesGuard],
            loadComponent: () =>
              import('./instance-settings-user-edit.page').then(
                (c) => c.InstanceSettingsUserEditPage,
              ),
          },
          {
            path: ':userId/edit',
            canDeactivate: [unsavedChangesGuard],
            loadComponent: () =>
              import('./instance-settings-user-edit.page').then(
                (c) => c.InstanceSettingsUserEditPage,
              ),
          },
          {
            path: '**',
            redirectTo: '',
          },
        ],
      },
      {
        path: 'teams',
        data: {breadcrumb: 'general.teams'},
        loadComponent: () =>
          import('./instance-settings-teams.page').then((c) => c.InstanceSettingsTeamsPage),
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'overview',
      },
      {
        path: '**',
        redirectTo: 'overview',
      },
    ],
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'm',
  },
];
