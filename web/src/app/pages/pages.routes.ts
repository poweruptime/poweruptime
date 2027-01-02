import {Routes} from '@angular/router';

import {isLoggedIn} from '@app/guards/is-logged-in.guard';
import {isSetupGuard} from '@app/guards/is-setup.guard';
import {statusPageGuard} from '@app/guards/status-page.guard';

import {environment} from '../util';
import {NO_PRELOAD} from '../util/preload-pages';

export const ROUTES: Routes = [
  {
    path: '',
    data: NO_PRELOAD,
    canActivate: [statusPageGuard],
    pathMatch: 'full',
    loadComponent: () => import('./outside.layout').then((c) => c.OutsideLayout),
    children: [
      {
        path: '',
        data: NO_PRELOAD,
        loadComponent: () =>
          import('./public/public-status-page.page').then((c) => c.PublicStatusPagePage),
      },
    ],
  },
  {
    path: '',
    canActivate: [isLoggedIn],
    loadChildren: () => import('./home/home.routes').then((r) => r.ROUTES),
  },
  {
    path: 'public',
    data: NO_PRELOAD,
    loadChildren: () => import('./public/public.routes').then((r) => r.ROUTES),
  },
  {
    path: 'auth',
    data: NO_PRELOAD,
    loadChildren: () => import('./auth/auth.routes').then((r) => r.ROUTES),
  },
  {
    path: 'email-change',
    data: NO_PRELOAD,
    loadChildren: () => import('./email-change/email-change.routes').then((r) => r.ROUTES),
  },
  {
    path: 'setup',
    data: NO_PRELOAD,
    canActivate: [isSetupGuard],
    loadComponent: () => import('./auth/auth.layout').then((c) => c.AuthLayout),
    children: [
      {
        path: '',
        data: NO_PRELOAD,
        loadComponent: () => import('./setup.page').then((c) => c.SetupPage),
      },
    ],
  },
  {
    path: 'not-found',
    data: NO_PRELOAD,
    loadComponent: () => import('./not-found.page').then((c) => c.NotFoundPage),
  },
  ...(environment.production ? [{path: '**', redirectTo: 'not-found'}] : []),
];
