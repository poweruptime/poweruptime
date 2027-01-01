import {inject} from '@angular/core';
import {Router} from '@angular/router';

import {EMPTY, catchError, exhaustMap, pipe, retry, switchMap, tap} from 'rxjs';

import {translate} from '@jsverse/transloco';
import {tapResponse} from '@ngrx/operators';
import {patchState, signalStore, withMethods, withState} from '@ngrx/signals';
import {rxMethod} from '@ngrx/signals/rxjs-interop';
import {toast} from '@spartan-ng/brain/sonner';

import {BackendType, injectAPI} from '@app/api';
import {injectConfirmDeleteDialog$, injectConfirmDialog$} from '@app/components';
import {SAVED} from '@app/form';

type Maintenance = BackendType['MaintenanceResponse'];

// A save can finish after another record was opened. That record must stay loaded.
const replaceLoaded =
  (saved: Maintenance) =>
  ({maintenance}: {maintenance: Maintenance | undefined}) => ({
    maintenance: maintenance?.id === saved.id ? saved : maintenance,
  });

/** Without waiting for the server, because it does not allow to end a maintenance twice */
const markFinished =
  (id: string) =>
  ({maintenance}: {maintenance: Maintenance | undefined}) => {
    const now = new Date().toISOString();
    return {
      maintenance:
        maintenance?.id === id
          ? {...maintenance, state: 'COMPLETED' as const, endsAt: now, endedAt: now}
          : maintenance,
    };
  };

const replaceUpdates =
  (id: string, change: (updates: Maintenance['updates']) => Maintenance['updates']) =>
  ({
    maintenance,
    updates,
  }: {
    maintenance: Maintenance | undefined;
    updates: Maintenance['updates'];
  }) => ({
    updates: maintenance?.id === id ? change(updates) : updates,
  });

/** One maintenance and its public updates */
export const MaintenanceStore = signalStore(
  withState<{
    maintenance: Maintenance | undefined;
    // Not read from the maintenance, because a new one resets the form and its unsaved changes
    updates: Maintenance['updates'];
    loading: boolean;
    saving: boolean;
    savingUpdate: boolean;
    error: unknown;
  }>({
    maintenance: undefined,
    updates: [],
    loading: false,
    saving: false,
    savingUpdate: false,
    error: undefined,
  }),
  withMethods(
    (
      store,
      api = injectAPI(),
      router = inject(Router),
      confirmDialog$ = injectConfirmDialog$(),
      confirmDeleteDialog$ = injectConfirmDeleteDialog$(),
    ) => ({
      loadById: rxMethod<string | undefined>(
        pipe(
          tap((id) =>
            patchState(store, {
              loading: !!id,
              maintenance: undefined,
              updates: [],
              error: undefined,
            }),
          ),
          switchMap((id) =>
            !id
              ? EMPTY
              : api.get('/v1/maintenance/{id}', {params: {path: {id}}}).pipe(
                  tapResponse({
                    next: (maintenance) =>
                      patchState(store, {
                        maintenance,
                        updates: maintenance.updates,
                        loading: false,
                      }),
                    error: (error) => patchState(store, {loading: false, error}),
                  }),
                ),
          ),
        ),
      ),
      create: rxMethod<BackendType['CreateMaintenanceDto']>(
        exhaustMap((body) => {
          patchState(store, {saving: true});
          return api.post('/v1/maintenance', {body}).pipe(
            tapResponse({
              next: () => {
                toast.success(translate('maintenance.created'));
                void router.navigate(['/t', body.teamId, 'maintenance'], {info: SAVED});
              },
              error: () => toast.error(translate('maintenance.error')),
              finalize: () => patchState(store, {saving: false}),
            }),
          );
        }),
      ),
      update: rxMethod<BackendType['UpdateMaintenanceDto']>(
        exhaustMap((body) => {
          patchState(store, {saving: true});
          return api.put('/v1/maintenance', {body}).pipe(
            tapResponse({
              next: (maintenance) => {
                patchState(store, replaceLoaded(maintenance));
                toast.success(translate('maintenance.updated'));
              },
              error: () => toast.error(translate('maintenance.error')),
              finalize: () => patchState(store, {saving: false}),
            }),
          );
        }),
      ),
      editActive: rxMethod<{id: string; body: BackendType['EditActiveMaintenanceDto']}>(
        exhaustMap(({id, body}) => {
          patchState(store, {saving: true});
          return api.put('/v1/maintenance/{id}/active', {params: {path: {id}}, body}).pipe(
            tapResponse({
              next: (maintenance) => {
                patchState(store, replaceLoaded(maintenance));
                toast.success(translate('maintenance.updated'));
              },
              error: () => toast.error(translate('maintenance.error')),
              finalize: () => patchState(store, {saving: false}),
            }),
          );
        }),
      ),
      finish: rxMethod<{id: string; title: string; hasUnsavedChanges?: boolean}>(
        exhaustMap(({id, title, hasUnsavedChanges}) =>
          confirmDialog$(
            translate('maintenance.confirmFinish.title', {title}),
            [
              translate('maintenance.confirmFinish.description'),
              ...(hasUnsavedChanges ? [translate('form.leave.description')] : []),
            ].join(' '),
          ).pipe(
            tap(() => patchState(store, {saving: true})),
            switchMap(() =>
              api.post('/v1/maintenance/{id}/finish', {params: {path: {id}}}).pipe(
                tap(() => {
                  patchState(store, markFinished(id));
                  toast.success(translate('maintenance.finished'));
                }),
                // Only for the exact time, so it does not matter if this fails
                switchMap(() =>
                  api.get('/v1/maintenance/{id}', {params: {path: {id}}}).pipe(
                    retry({count: 2, delay: 1000}),
                    catchError(() => EMPTY),
                  ),
                ),
                tapResponse({
                  next: (maintenance) => patchState(store, replaceLoaded(maintenance)),
                  error: () => toast.error(translate('maintenance.error')),
                  finalize: () => patchState(store, {saving: false}),
                }),
              ),
            ),
          ),
        ),
      ),
      saveUpdate: rxMethod<{id: string; updateId?: string; body: string; onSaved: () => void}>(
        exhaustMap(({id, updateId, body, onSaved}) => {
          patchState(store, {savingUpdate: true});
          const request = updateId
            ? api.put('/v1/maintenance/{id}/updates/{updateId}', {
                params: {path: {id, updateId}},
                body: {body},
              })
            : api.post('/v1/maintenance/{id}/updates', {params: {path: {id}}, body: {body}});
          return request.pipe(
            tapResponse({
              next: ({updates}) => {
                patchState(
                  store,
                  replaceUpdates(id, () => updates),
                );
                onSaved();
                toast.success(
                  translate(updateId ? 'maintenance.updateSaved' : 'maintenance.published'),
                );
              },
              error: () => toast.error(translate('maintenance.error')),
              finalize: () => patchState(store, {savingUpdate: false}),
            }),
          );
        }),
      ),
      deleteUpdate: rxMethod<{id: string; updateId: string}>(
        exhaustMap(({id, updateId}) =>
          confirmDeleteDialog$(
            translate('maintenance.confirmDeleteUpdate.title'),
            translate('maintenance.confirmDeleteUpdate.description'),
          ).pipe(
            switchMap(() =>
              api
                .delete('/v1/maintenance/{id}/updates/{updateId}', {
                  params: {path: {id, updateId}},
                })
                .pipe(
                  tapResponse({
                    next: () => {
                      patchState(
                        store,
                        replaceUpdates(id, (updates) => updates.filter((it) => it.id !== updateId)),
                      );
                      toast.success(translate('maintenance.updateDeleted'));
                    },
                    error: () => toast.error(translate('maintenance.error')),
                  }),
                ),
            ),
          ),
        ),
      ),
    }),
  ),
);
