import {Routes} from '@angular/router';

import {unsavedChangesGuard} from '@app/form';

export const ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./team-edit.layout').then((c) => c.TeamEditLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./team-general.page').then((c) => c.TeamGeneralPage),
      },
      {
        path: 'members',
        data: {breadcrumb: 'team.members.title'},
        loadComponent: () => import('./team-members.page').then((c) => c.TeamMembersPage),
      },
      {
        path: 'api-tokens',
        data: {breadcrumb: 'apiToken.title'},
        loadComponent: () => import('./team-api-tokens.page').then((c) => c.TeamApiTokensPage),
      },
      {
        path: '**',
        redirectTo: '',
      },
    ],
  },
];
