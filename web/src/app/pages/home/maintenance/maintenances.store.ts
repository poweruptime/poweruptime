import {Observable, exhaustMap, filter, pipe, switchMap, tap} from 'rxjs';

import {translate} from '@jsverse/transloco';
import {tapResponse} from '@ngrx/operators';
import {patchState, signalStore, withMethods, withState} from '@ngrx/signals';
import {setAllEntities, withEntities} from '@ngrx/signals/entities';
import {rxMethod} from '@ngrx/signals/rxjs-interop';
import {toast} from '@spartan-ng/brain/sonner';

import {BackendType, injectAPI} from '@app/api';
import {injectConfirmDeleteDialog$, injectConfirmDialog$} from '@app/components';
import {
  PaginationDto,
  setError,
  setFulfilled,
  setPending,
  setTotalElements,
  withPaginatedTable,
  withRequestStatus,
} from '@app/services/store-features';

import {MaintenanceState} from './maintenance.types';

interface MaintenanceFilter {
  teamId: string | undefined;
  states: MaintenanceState[];
  search: string | undefined;
}

export const MaintenancesStore = signalStore(
  withState<MaintenanceFilter>({
    teamId: undefined,
    states: [],
    search: undefined,
  }),
  withRequestStatus(),
  withEntities<BackendType['MaintenanceResponse']>(),
  withPaginatedTable<BackendType['MaintenanceResponse']>({
    columnsToDisplay: ['title', 'state', 'startsAt', 'monitors', 'settings', 'actions'],
    // The backend puts active windows first, then the next upcoming ones
    defaultSortBy: 'state',
  }),
  withMethods(
    (
      store,
      api = injectAPI(),
      confirmDialog$ = injectConfirmDialog$(),
      confirmDeleteDialog$ = injectConfirmDeleteDialog$(),
    ) => {
      const load = rxMethod<MaintenanceFilter & PaginationDto>(
        pipe(
          filter(({teamId}) => !!teamId),
          tap(({teamId, states, search}) =>
            patchState(store, {teamId, states, search}, setPending()),
          ),
          switchMap((query) =>
            api.get('/v1/maintenance', {params: {query}}).pipe(
              tapResponse({
                next: ({data, numberOfItems}) => {
                  const lastPage = Math.max(Math.ceil(numberOfItems / query.size) - 1, 0);
                  if (query.page > lastPage) {
                    // The last window of the page is gone, changing the page loads again
                    store.setPage(lastPage);
                    return;
                  }
                  patchState(
                    store,
                    setAllEntities(data),
                    setTotalElements(numberOfItems),
                    setFulfilled(),
                  );
                },
                error: (error) => patchState(store, setError(error)),
              }),
            ),
          ),
        ),
      );

      const reload = () =>
        load({
          teamId: store.teamId(),
          states: store.states(),
          search: store.search(),
          ...store.pageable(),
        });

      const runAndReload = (request: Observable<unknown>, success: string) =>
        request.pipe(
          tapResponse({
            next: () => toast.success(translate(success)),
            error: () => toast.error(translate('maintenance.error')),
            finalize: reload,
          }),
        );

      return {
        load,
        finish: rxMethod<{id: string; title: string}>(
          exhaustMap(({id, title}) =>
            confirmDialog$(
              translate('maintenance.confirmFinish.title', {title}),
              translate('maintenance.confirmFinish.description'),
            ).pipe(
              switchMap(() =>
                runAndReload(
                  api.post('/v1/maintenance/{id}/finish', {params: {path: {id}}}),
                  'maintenance.finished',
                ),
              ),
            ),
          ),
        ),
        delete: rxMethod<{id: string; title: string}>(
          exhaustMap(({id, title}) =>
            confirmDeleteDialog$(
              translate('maintenance.confirmDelete.title', {title}),
              translate('maintenance.confirmDelete.description'),
            ).pipe(
              switchMap(() =>
                runAndReload(
                  api.delete('/v1/maintenance/{id}', {params: {path: {id}}}),
                  'maintenance.deleted',
                ),
              ),
            ),
          ),
        ),
      };
    },
  ),
);
