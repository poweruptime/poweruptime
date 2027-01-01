import {DestroyRef, computed, effect, inject, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRouteSnapshot, NavigationEnd, Router} from '@angular/router';

import {map} from 'rxjs';
import {filter} from 'rxjs/operators';

import {createInjectable} from 'ngxtension/create-injectable';

import {SelectedTeamStore} from './team';

export interface Breadcrumb {
  url: string;
  /** Translation key */
  label?: string;
  /** Names are not translated */
  text?: string;
}

/**
 * The path to the current page: the team of the URL, the `breadcrumb` of every route, which is a translation key, and
 * the name that the page sets with `injectBreadcrumbName`
 */
export const BreadcrumbService = createInjectable(() => {
  const router = inject(Router);
  const selectedTeamStore = inject(SelectedTeamStore);

  const routes = toSignal(
    router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => {
        const found: ((Breadcrumb & {isTeam?: false}) | {url: string; isTeam: true})[] = [];
        let path = '';
        let route: ActivatedRouteSnapshot | null = router.routerState.snapshot.root;
        while (route) {
          path += route.url.map((it) => `/${it.path}`).join('');
          if (route.routeConfig?.path === ':teamId') {
            found.push({url: path, isTeam: true});
          }
          // Routes without a path of their own inherit the data of their parent
          const label: string | undefined = route.routeConfig?.data?.['breadcrumb'];
          if (label) {
            found.push({url: path, label});
          }
          route = route.firstChild;
        }
        return found;
      }),
    ),
    {initialValue: []},
  );

  const name = signal<string | undefined>(undefined);

  return {
    name,
    breadcrumbs: computed(() => {
      const breadcrumbs: Breadcrumb[] = routes().flatMap((it) => {
        if (!it.isTeam) return [it];
        const team = selectedTeamStore.selectedTeam();
        return team ? [{url: it.url, text: team.name}] : [];
      });
      const text = name();
      return text ? [...breadcrumbs, {url: router.url, text}] : breadcrumbs;
    }),
  };
});

/** Shows the name of what the page is about as the last breadcrumb */
export function injectBreadcrumbName(name: () => string | undefined) {
  const service = inject(BreadcrumbService);
  effect(() => service.name.set(name()));
  inject(DestroyRef).onDestroy(() => service.name.set(undefined));
}
