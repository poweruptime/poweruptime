import {inject} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';

import {distinctUntilChanged, filter, pipe, switchMap, tap} from 'rxjs';

import {translate} from '@jsverse/transloco';
import {tapResponse} from '@ngrx/operators';
import {patchState, signalStore, withMethods, withState} from '@ngrx/signals';
import {rxMethod} from '@ngrx/signals/rxjs-interop';
import {toast} from '@spartan-ng/brain/sonner';

import {BackendType, injectAPI} from '@app/api';
import {injectConfirmDeleteDialog$} from '@app/components/_dialog/confirm-dialog';
import {SAVED} from '@app/form/form-changes';
import {setError, setFulfilled, setPending, withRequestStatus} from '@app/services/store-features';

export const StatusPageEditStore = signalStore(
  withRequestStatus(),
  withState<{
    statusPage: BackendType['StatusPageResponse'] | undefined;
  }>({
    statusPage: undefined,
  }),
  withMethods(
    (
      store,
      router = inject(Router),
      relativeTo = inject(ActivatedRoute),
      api = injectAPI(),
      confirmDialog$ = injectConfirmDeleteDialog$(),
    ) => ({
      loadById: rxMethod<string | undefined>(
        pipe(
          filter((it): it is string => !!it),
          distinctUntilChanged(),
          tap(() => patchState(store, setPending(), {statusPage: undefined})),
          switchMap((id) =>
            api.get('/v1/status-page/{id}', {params: {path: {id}}}).pipe(
              tapResponse({
                next: (statusPage) => patchState(store, {statusPage}, setFulfilled()),
                error: (error) => patchState(store, setError(error)),
              }),
            ),
          ),
        ),
      ),
      create: rxMethod<BackendType['CreateStatusPageDto']>(
        pipe(
          tap(() => patchState(store, setPending())),
          switchMap((body) =>
            api.post('/v1/status-page', {body}).pipe(
              tapResponse({
                next: ({name, slug}) => {
                  patchState(store, setFulfilled());
                  toast.success(translate('statusPage.edit.created', {name}));
                  void router.navigate(['../', slug], {relativeTo, info: SAVED});
                },
                error: (error) => {
                  patchState(store, setError(error));
                  toast.error(translate('statusPage.edit.error'));
                },
              }),
            ),
          ),
        ),
      ),
      update: rxMethod<BackendType['UpdateStatusPageDto']>(
        pipe(
          tap(() => patchState(store, setPending())),
          switchMap((body) =>
            api.put('/v1/status-page', {body}).pipe(
              tapResponse({
                next: (statusPage) => {
                  patchState(store, {statusPage}, setFulfilled());
                  toast.success(translate('statusPage.edit.saved', {name: statusPage.name}));
                },
                error: (error) => {
                  patchState(store, setError(error));
                  toast.error(translate('statusPage.edit.error'));
                },
              }),
            ),
          ),
        ),
      ),
      delete: rxMethod<BackendType['StatusPageResponse']>(
        switchMap(({slug: id, name}) =>
          confirmDialog$(
            translate('statusPage.edit.delete.confirm', {name}),
            translate('statusPage.edit.delete.confirmDescription'),
            translate('general.delete'),
          ).pipe(
            tap(() => patchState(store, setPending())),
            switchMap(() =>
              api.delete('/v1/status-page/{id}', {params: {path: {id}}}).pipe(
                tapResponse({
                  next: () => {
                    patchState(store, setFulfilled());
                    toast.success(translate('statusPage.edit.deleted', {name}));
                    void router.navigate(['../'], {relativeTo, info: SAVED});
                  },
                  error: (error) => {
                    patchState(store, setError(error));
                    toast.error(translate('statusPage.edit.error'));
                  },
                }),
              ),
            ),
          ),
        ),
      ),
    }),
  ),
);
