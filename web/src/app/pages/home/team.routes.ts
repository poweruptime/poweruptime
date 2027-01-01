import {Routes} from '@angular/router';

import {unsavedChangesGuard} from '@app/form';
import {teamSelectedGuard} from '@app/guards/team-selected.guard';

export const ROUTES: Routes = [
  {
    path: '',
    data: {breadcrumb: 'general.teams'},
    loadComponent: () => import('./home.layout').then((c) => c.HomeLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./team/teams.page').then((c) => c.TeamsPage),
      },
      {
        path: 'new',
        data: {breadcrumb: 'team.create.create'},
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./team/team-create.page').then((c) => c.TeamCreatePage),
      },
      {
        path: 'join/:token',
        loadComponent: () => import('./team-join.page').then((c) => c.TeamJoinPage),
      },
    ],
  },
  {
    path: ':teamId',
    canActivate: [teamSelectedGuard],
    loadComponent: () => import('./home.layout').then((c) => c.HomeLayout),
    loadChildren: () => import('./selected-team.routes').then((r) => r.ROUTES),
  },
];
