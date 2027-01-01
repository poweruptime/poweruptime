import {Routes} from '@angular/router';

import {unsavedChangesGuard} from '@app/form';

export const ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./profile.layout').then((c) => c.ProfileLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./profile-general.page').then((c) => c.ProfileGeneralPage),
      },
      {
        path: 'security',
        data: {breadcrumb: 'general.security'},
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./profile-security.page').then((c) => c.ProfileSecurityPage),
      },
      {
        path: 'sessions',
        data: {breadcrumb: 'general.sessions'},
        loadComponent: () => import('./profile-sessions.page').then((c) => c.ProfileSessionsPage),
      },
      {
        path: 'api-tokens',
        data: {breadcrumb: 'apiToken.title'},
        loadComponent: () =>
          import('./profile-api-tokens.page').then((c) => c.ProfileApiTokensPage),
      },
      {
        path: '**',
        redirectTo: '/profile',
      },
    ],
  },
];
