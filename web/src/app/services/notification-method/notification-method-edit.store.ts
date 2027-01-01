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

export const NotificationMethodEditStore = signalStore(
  withRequestStatus(),
  withState<{
    notificationMethod: BackendType['NotificationMethodResponse'] | undefined;
  }>({
    notificationMethod: undefined,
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
          tap(() => patchState(store, setPending(), {notificationMethod: undefined})),
          switchMap((id) =>
            api.get('/v1/notification-method/{id}', {params: {path: {id}}}).pipe(
              tapResponse({
                next: (notificationMethod) =>
                  patchState(store, {notificationMethod}, setFulfilled()),
                error: (error) => patchState(store, setError(error)),
              }),
            ),
          ),
        ),
      ),
      create: rxMethod<BackendType['CreateNotificationMethodDto']>(
        pipe(
          tap(() => patchState(store, setPending())),
          switchMap((body) =>
            api.post('/v1/notification-method', {body}).pipe(
              tapResponse({
                next: ({name}) => {
                  patchState(store, setFulfilled());
                  toast.success(
                    translate(
                      body.testSend
                        ? 'notificationMethod.edit.savedAndTested'
                        : 'notificationMethod.edit.created',
                      {name},
                    ),
                  );
                  void router.navigate(['../'], {relativeTo, info: SAVED});
                },
                error: (error) => {
                  patchState(store, setError(error));
                  toast.error(translate('notificationMethod.edit.error'));
                },
              }),
            ),
          ),
        ),
      ),
      update: rxMethod<BackendType['UpdateNotificationMethodDto']>(
        pipe(
          tap(() => patchState(store, setPending())),
          switchMap((body) =>
            api.put('/v1/notification-method', {body}).pipe(
              tapResponse({
                next: (notificationMethod) => {
                  patchState(store, {notificationMethod}, setFulfilled());
                  toast.success(
                    translate(
                      body.testSend
                        ? 'notificationMethod.edit.savedAndTested'
                        : 'notificationMethod.edit.saved',
                      {name: notificationMethod.name},
                    ),
                  );
                },
                error: (error) => {
                  patchState(store, setError(error));
                  toast.error(translate('notificationMethod.edit.error'));
                },
              }),
            ),
          ),
        ),
      ),
      delete: rxMethod<BackendType['NotificationMethodResponse']>(
        switchMap(({id, name}) =>
          confirmDialog$(
            translate('notificationMethod.edit.delete.confirm', {name}),
            translate('notificationMethod.edit.delete.confirmDescription'),
            translate('general.delete'),
          ).pipe(
            tap(() => patchState(store, setPending())),
            switchMap(() =>
              api.delete('/v1/notification-method/{id}', {params: {path: {id}}}).pipe(
                tapResponse({
                  next: () => {
                    patchState(store, setFulfilled());
                    toast.success(translate('notificationMethod.list.deleteSuccess'));
                    void router.navigate(['../'], {relativeTo, info: SAVED});
                  },
                  error: (error) => {
                    patchState(store, setError(error));
                    toast.error(translate('notificationMethod.edit.error'));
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
