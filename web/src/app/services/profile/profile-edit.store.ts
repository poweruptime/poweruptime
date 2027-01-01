import {pipe, switchMap, tap} from 'rxjs';

import {translate} from '@jsverse/transloco';
import {tapResponse} from '@ngrx/operators';
import {patchState, signalStore, withMethods} from '@ngrx/signals';
import {rxMethod} from '@ngrx/signals/rxjs-interop';
import {toast} from '@spartan-ng/brain/sonner';

import {BackendType, injectAPI} from '@app/api';
import {setError, setFulfilled, setPending, withRequestStatus} from '@app/services/store-features';

export const ProfileEditStore = signalStore(
  withRequestStatus(),
  withMethods((store, api = injectAPI()) => ({
    requestEmailChange: rxMethod<{body: BackendType['UpdateEmailDto']; onSuccess: () => void}>(
      pipe(
        tap(() => patchState(store, setPending())),
        switchMap(({body, onSuccess}) =>
          api.put('/v1/profile/email', {body}).pipe(
            tapResponse({
              next: () => {
                patchState(store, setFulfilled());
                toast.success(translate('profile.email.requested'));
                onSuccess();
              },
              error: (error) => {
                patchState(store, setError(error));

                const httpCode = store.error()?.httpCode;
                const codeName = store.error()?.codeName;
                if (httpCode === 429) {
                  if (codeName === 'EMAIL_ALREADY_CHANGED') {
                    toast.error(translate('profile.email.changedRecently'));
                  } else {
                    toast.error(translate('profile.email.rateLimit'));
                  }
                } else if (httpCode === 403) {
                  toast.error(translate('profile.password.incorrect'));
                } else if (httpCode === 400) {
                  toast.error(translate('profile.email.same'));
                }
              },
            }),
          ),
        ),
      ),
    ),
    updatePassword: rxMethod<{body: BackendType['UpdatePasswordDto']; onSuccess: () => void}>(
      pipe(
        tap(() => patchState(store, setPending())),
        switchMap(({body, onSuccess}) =>
          api.put('/v1/profile/password', {body}).pipe(
            tapResponse({
              next: () => {
                patchState(store, setFulfilled());
                toast.success(translate('profile.password.updated'));
                onSuccess();
              },
              error: (error) => {
                patchState(store, setError(error));

                const httpCode = store.error()?.httpCode;
                if (httpCode === 403) {
                  toast.error(translate('profile.password.incorrect'));
                }
              },
            }),
          ),
        ),
      ),
    ),
  })),
);
