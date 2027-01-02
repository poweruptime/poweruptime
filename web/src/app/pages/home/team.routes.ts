import {Routes} from '@angular/router';

import {unsavedChangesGuard} from '@app/form';
import {teamSelectedGuard} from '@app/guards/team-selected.guard';

import {ROUTES as SELECTED_TEAM_ROUTES} from './selected-team.routes';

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
    children: SELECTED_TEAM_ROUTES,
  },
];
