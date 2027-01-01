import {HttpErrorResponse} from '@angular/common/http';
import {inject} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';

import {distinctUntilChanged, filter, pipe, switchMap, tap} from 'rxjs';

import {translate} from '@jsverse/transloco';
import {tapResponse} from '@ngrx/operators';
import {patchState, signalStore, withMethods, withState} from '@ngrx/signals';
import {rxMethod} from '@ngrx/signals/rxjs-interop';
import {toast} from '@spartan-ng/brain/sonner';

import {BackendType, injectAPI} from '@app/api';
import {SAVED} from '@app/form/form-changes';
import {setError, setFulfilled, setPending, withRequestStatus} from '@app/services/store-features';

export const UserEditStore = signalStore(
  withRequestStatus(),
  withState<{
    user: BackendType['UserResponse'] | undefined;
  }>({
    user: undefined,
  }),
  withMethods(
    (store, router = inject(Router), relativeTo = inject(ActivatedRoute), api = injectAPI()) => ({
      loadById: rxMethod<string | undefined>(
        pipe(
          filter((it): it is string => !!it),
          distinctUntilChanged(),
          tap(() => patchState(store, setPending(), {user: undefined})),
          switchMap((id) =>
            api
              .get('/v1/user/{id}', {
                params: {
                  path: {
                    id,
                  },
                },
              })
              .pipe(
                tapResponse({
                  next: (user) => patchState(store, {user}, setFulfilled()),
                  error: (error) => patchState(store, setError(error)),
                }),
              ),
          ),
        ),
      ),
      create: rxMethod<BackendType['CreateUserDto']>(
        pipe(
          tap(() => patchState(store, setPending())),
          switchMap((body) =>
            api.post('/v1/user', {body}).pipe(
              tapResponse({
                next: ({name}) => {
                  patchState(store, setFulfilled());
                  toast.success(
                    translate(body.sendInvitation ? 'user.create.invited' : 'user.create.created', {
                      name,
                    }),
                  );
                  void router.navigate(['../'], {relativeTo, info: SAVED});
                },
                error: (error) => {
                  patchState(store, setError(error));
                  toast.error(
                    translate(
                      (error as HttpErrorResponse).error?.codeName === 'USER_EMAIL_ALREADY_TAKEN'
                        ? 'user.emailTaken'
                        : 'user.saveError',
                    ),
                  );
                },
              }),
            ),
          ),
        ),
      ),
      update: rxMethod<BackendType['UpdateUserDto']>(
        pipe(
          tap(() => patchState(store, setPending())),
          switchMap((body) =>
            api.put('/v1/user', {body}).pipe(
              tapResponse({
                next: (user) => {
                  patchState(store, {user}, setFulfilled());
                  toast.success(
                    translate(body.sendInvitation ? 'user.create.invited' : 'user.edit.saved', {
                      name: user.name,
                    }),
                  );
                },
                error: (error) => {
                  patchState(store, setError(error));
                  toast.error(translate('user.saveError'));
                },
              }),
            ),
          ),
        ),
      ),
    }),
  ),
);
