import {pipe, switchMap, tap} from 'rxjs';

import {translate} from '@jsverse/transloco';
import {tapResponse} from '@ngrx/operators';
import {patchState, signalStore, withHooks, withMethods, withState} from '@ngrx/signals';
import {rxMethod} from '@ngrx/signals/rxjs-interop';
import {toast} from '@spartan-ng/brain/sonner';

import {BackendType, injectAPI} from '@app/api';
import {setError, setFulfilled, setPending, withRequestStatus} from '@app/services/store-features';

type MFAEditStoreState = 'DISABLED' | 'ENABLED' | 'CONFIRM';

export const MFAEditStore = signalStore(
  withRequestStatus(),
  withState<{
    /** Unknown until it is loaded */
    state: MFAEditStoreState | undefined;
    base32Secret: string | undefined;
    backupCodes: string[] | undefined;
  }>({
    state: undefined,
    base32Secret: undefined,
    backupCodes: undefined,
  }),
  withMethods((store, api = injectAPI()) => ({
    setDone() {
      patchState(store, {backupCodes: undefined});
    },
    cancelSetup() {
      patchState(store, {state: 'DISABLED' as const, base32Secret: undefined});
    },
    load: rxMethod<void>(
      pipe(
        tap(() => patchState(store, setPending())),
        switchMap(() =>
          api.get('/v1/profile/mfa/state').pipe(
            tapResponse({
              next: (state) => patchState(store, setFulfilled(), {state}),
              error: (error) => patchState(store, setError(error)),
            }),
          ),
        ),
      ),
    ),
    setup: rxMethod<void>(
      pipe(
        tap(() => patchState(store, setPending())),
        switchMap(() =>
          api.get('/v1/profile/mfa').pipe(
            tapResponse({
              next: ({base32Secret}) =>
                patchState(store, setFulfilled(), {
                  base32Secret,
                  state: 'CONFIRM' as const,
                }),
              error: (error) => patchState(store, setError(error)),
            }),
          ),
        ),
      ),
    ),
    confirm: rxMethod<BackendType['ConfirmMFADto']>(
      pipe(
        tap(() => patchState(store, setPending())),
        switchMap((body) =>
          api.post('/v1/profile/mfa', {body}).pipe(
            tapResponse({
              next: ({backupCodes}) =>
                patchState(store, setFulfilled(), {
                  backupCodes,
                  state: 'ENABLED' as const,
                  base32Secret: undefined,
                }),
              error: (error) => {
                patchState(store, setError(error));
                toast.error(translate('mfa.confirm.wrong'));
              },
            }),
          ),
        ),
      ),
    ),
    delete: rxMethod<void>(
      pipe(
        tap(() => patchState(store, setPending())),
        switchMap(() =>
          api.delete('/v1/profile/mfa').pipe(
            tapResponse({
              next: () =>
                patchState(store, setFulfilled(), {
                  state: 'DISABLED' as const,
                  backupCodes: undefined,
                }),
              error: (error) => patchState(store, setError(error)),
            }),
          ),
        ),
      ),
    ),
  })),
  withHooks({
    onInit(store) {
      store.load();
    },
  }),
);
