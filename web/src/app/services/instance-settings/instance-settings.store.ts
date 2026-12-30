import {inject} from '@angular/core';

import {catchError, filter, pipe, switchMap, tap, throwError} from 'rxjs';

import {tapResponse} from '@ngrx/operators';
import {patchState, signalStore, withHooks, withMethods, withState} from '@ngrx/signals';
import {rxMethod} from '@ngrx/signals/rxjs-interop';

import {BackendType, injectAPI} from '@app/api';
import {setError, setFulfilled, setPending, withRequestStatus} from '@app/services/store-features';

import {InfoStore} from '../info.store';

export const InstanceSettingsStore = signalStore(
  {providedIn: 'root'},
  withRequestStatus(),
  withState<{
    settings: BackendType['InstanceSettingsResponse'] | undefined;
  }>({
    settings: undefined,
  }),
  withMethods((store, api = injectAPI(), infoStore = inject(InfoStore)) => ({
    setSettings(settings: BackendType['InstanceSettingsResponse']) {
      patchState(store, {settings});
    },
    load: rxMethod<void>(
      pipe(
        tap(() => patchState(store, setPending())),
        switchMap(() =>
          api.get('/v1/instance-settings').pipe(
            tapResponse({
              next: (settings) => patchState(store, {settings}, setFulfilled()),
              error: (error) => patchState(store, setError(error)),
            }),
          ),
        ),
      ),
    ),
    setPermissions: rxMethod<
      Pick<
        BackendType['InstanceSettingsResponse'],
        'isUserAllowedToCreateTeams' | 'isUserAllowedToCreateApiTokens'
      >
    >(
      pipe(
        tap(() => patchState(store, setPending())),
        switchMap(({isUserAllowedToCreateTeams, isUserAllowedToCreateApiTokens}) =>
          api
            .put('/v1/instance-settings/isUserAllowedToCreateTeams', {
              body: {it: isUserAllowedToCreateTeams},
            })
            .pipe(
              // One after the other, because each answer contains all settings
              switchMap((saved) =>
                api
                  .put('/v1/instance-settings/isUserAllowedToCreateApiTokens', {
                    body: {it: isUserAllowedToCreateApiTokens},
                  })
                  .pipe(
                    catchError((error) => {
                      // The first setting is saved nevertheless. The others can be newer than this answer.
                      patchState(store, ({settings}) => ({
                        settings: settings && {
                          ...settings,
                          isUserAllowedToCreateTeams: saved.isUserAllowedToCreateTeams,
                        },
                      }));
                      return throwError(() => error);
                    }),
                  ),
              ),
              tapResponse({
                next: (settings) => patchState(store, {settings}, setFulfilled()),
                error: (error) => patchState(store, setError(error)),
                finalize: () => infoStore.resetIsUserAllowedToCreateTeams(),
              }),
            ),
        ),
      ),
    ),
    setShowNewVersionDialog: rxMethod<boolean | null>(
      pipe(
        filter((it): it is boolean => it !== null),
        tap(() => patchState(store, setPending())),
        switchMap((it) =>
          api.put('/v1/instance-settings/showNewVersionDialog', {body: {it}}).pipe(
            tapResponse({
              next: (settings) => {
                patchState(store, {settings}, setFulfilled());
                infoStore.resetShowNewVersionDialog();
              },
              error: (error) => patchState(store, setError(error)),
            }),
          ),
        ),
      ),
    ),
    setTrustOAuthProviderMFA: rxMethod<boolean | null>(
      pipe(
        filter((it): it is boolean => it !== null),
        tap(() => patchState(store, setPending())),
        switchMap((it) =>
          api.put('/v1/instance-settings/trustOAuthProviderMFA', {body: {it}}).pipe(
            tapResponse({
              next: (settings) => patchState(store, {settings}, setFulfilled()),
              error: (error) => patchState(store, setError(error)),
            }),
          ),
        ),
      ),
    ),
    setTimezone: rxMethod<string | null>(
      pipe(
        filter((it): it is string => !!it),
        tap(() => patchState(store, setPending())),
        switchMap((it) =>
          api.put('/v1/instance-settings/timezone', {body: {it}}).pipe(
            tapResponse({
              next: (settings) => patchState(store, {settings}, setFulfilled()),
              error: (error) => patchState(store, setError(error)),
            }),
          ),
        ),
      ),
    ),
    setRetention: rxMethod<BackendType['SettingRetentionDto']>(
      pipe(
        tap(() => patchState(store, setPending())),
        switchMap((body) =>
          api.put('/v1/instance-settings/retention', {body}).pipe(
            tapResponse({
              next: (settings) => patchState(store, {settings}, setFulfilled()),
              error: (error) => patchState(store, setError(error)),
            }),
          ),
        ),
      ),
    ),
  })),
  withHooks((store) => ({
    onInit: () => {
      store.load();
    },
  })),
);
