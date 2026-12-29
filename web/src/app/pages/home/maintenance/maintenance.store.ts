import {computed, inject} from '@angular/core';
import {Router} from '@angular/router';

import {EMPTY, concatMap, exhaustMap, pipe, switchMap, tap} from 'rxjs';

import {translate} from '@jsverse/transloco';
import {tapResponse} from '@ngrx/operators';
import {patchState, signalStore, withComputed, withMethods, withState} from '@ngrx/signals';
import {rxMethod} from '@ngrx/signals/rxjs-interop';
import {toast} from '@spartan-ng/brain/sonner';

import {BackendType, injectAPI} from '@app/api';

import {allPages} from './all-pages';
import {MaintenanceState} from './maintenance.types';

export const MaintenanceStore = signalStore(
  withState<{
    maintenances: BackendType['MaintenanceResponse'][];
    maintenance: BackendType['MaintenanceResponse'] | undefined;
    state: MaintenanceState;
    loading: boolean;
    error: unknown;
  }>({
    maintenances: [],
    maintenance: undefined,
    state: 'UPCOMING',
    loading: false,
    error: undefined,
  }),
  withComputed(({maintenances}) => ({
    isEmpty: computed(() => maintenances().length === 0),
  })),
  withMethods((store, api = injectAPI(), router = inject(Router)) => ({
    setState(state: MaintenanceState) {
      patchState(store, {state});
    },
    load: rxMethod<{teamId: string | undefined; state: MaintenanceState}>(
      pipe(
        tap(() => patchState(store, {loading: true, error: undefined, maintenances: []})),
        switchMap(({teamId, state}) =>
          !teamId
            ? EMPTY
            : allPages((page) =>
                api.get('/v1/maintenance', {
                  params: {query: {teamId, state, page, size: 100}},
                }),
              ).pipe(
                tapResponse({
                  next: (response) =>
                    patchState(store, {
                      maintenances: response,
                      loading: false,
                      error: undefined,
                    }),
                  error: (error) => patchState(store, {loading: false, error}),
                }),
              ),
        ),
      ),
    ),
    loadById: rxMethod<string | undefined>(
      pipe(
        tap((id) => patchState(store, {loading: !!id, maintenance: undefined, error: undefined})),
        switchMap((id) =>
          !id
            ? EMPTY
            : api.get('/v1/maintenance/{id}', {params: {path: {id}}}).pipe(
                tapResponse({
                  next: (maintenance) => patchState(store, {maintenance, loading: false}),
                  error: (error) => patchState(store, {loading: false, error}),
                }),
              ),
        ),
      ),
    ),
    create: rxMethod<BackendType['CreateMaintenanceDto']>(
      exhaustMap((body) =>
        api.post('/v1/maintenance', {body}).pipe(
          tapResponse({
            next: () => {
              toast.success(translate('maintenance.created'));
              void router.navigate(['/t', body.teamId, 'maintenance']);
            },
            error: () => toast.error(translate('maintenance.error')),
          }),
        ),
      ),
    ),
    update: rxMethod<BackendType['UpdateMaintenanceDto']>(
      exhaustMap((body) =>
        api.put('/v1/maintenance', {body}).pipe(
          tapResponse({
            next: (maintenance) => {
              patchState(store, {maintenance});
              toast.success(translate('maintenance.updated'));
            },
            error: () => toast.error(translate('maintenance.error')),
          }),
        ),
      ),
    ),
    editActive: rxMethod<{id: string; body: BackendType['EditActiveMaintenanceDto']}>(
      exhaustMap(({id, body}) =>
        api.put('/v1/maintenance/{id}/active', {params: {path: {id}}, body}).pipe(
          tapResponse({
            next: (maintenance) => {
              patchState(store, {maintenance});
              toast.success(translate('maintenance.updated'));
            },
            error: () => toast.error(translate('maintenance.error')),
          }),
        ),
      ),
    ),
    finish: rxMethod<string>(
      concatMap((id) =>
        api.post('/v1/maintenance/{id}/finish', {params: {path: {id}}}).pipe(
          tapResponse({
            next: () => {
              if (store.state() === 'ACTIVE') {
                patchState(store, {
                  maintenances: store.maintenances().filter((item) => item.id !== id),
                });
              }
              toast.success(translate('maintenance.finished'));
            },
            error: () => toast.error(translate('maintenance.error')),
          }),
        ),
      ),
    ),
    publish: rxMethod<{id: string; body: string; onPublished: () => void}>(
      exhaustMap(({id, body, onPublished}) =>
        api.post('/v1/maintenance/{id}/updates', {params: {path: {id}}, body: {body}}).pipe(
          tapResponse({
            next: (updated) => {
              patchState(store, {
                maintenances: store.maintenances().map((item) => (item.id === id ? updated : item)),
              });
              onPublished();
              toast.success(translate('maintenance.published'));
            },
            error: () => toast.error(translate('maintenance.error')),
          }),
        ),
      ),
    ),
    delete: rxMethod<string>(
      concatMap((id) =>
        api.delete('/v1/maintenance/{id}', {params: {path: {id}}}).pipe(
          tapResponse({
            next: () => {
              patchState(store, {
                maintenances: store.maintenances().filter((maintenance) => maintenance.id !== id),
              });
              toast.success(translate('maintenance.deleted'));
            },
            error: () => toast.error(translate('maintenance.error')),
          }),
        ),
      ),
    ),
  })),
);
