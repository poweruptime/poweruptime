import {Observable, pipe, switchMap, tap} from 'rxjs';

import {translate} from '@jsverse/transloco';
import {tapResponse} from '@ngrx/operators';
import {patchState, signalStore, withMethods, withState} from '@ngrx/signals';
import {setAllEntities, withEntities} from '@ngrx/signals/entities';
import {rxMethod} from '@ngrx/signals/rxjs-interop';
import {toast} from '@spartan-ng/brain/sonner';

import {BackendType, injectAPI} from '@app/api';
import {injectConfirmDeleteDialog$} from '@app/components/_dialog/confirm-dialog';
import {
  PaginationDto,
  setError,
  setFulfilled,
  setPending,
  setTotalElements,
  withPaginatedTable,
  withRequestStatus,
} from '@app/services/store-features';

export const ApiTokensStore = signalStore(
  // Without a team the tokens of the user are loaded
  withState<{teamId: string | undefined}>({teamId: undefined}),
  withRequestStatus(),
  withEntities<BackendType['ApiTokenResponse']>(),
  withPaginatedTable<BackendType['ApiTokenResponse']>({
    columnsToDisplay: ['name', 'team.name', 'lastUsedAt', 'expiresAt', 'createdAt', 'actions'],
    defaultSortBy: 'createdAt',
    defaultSortDirection: 'desc',
    paramPrefix: 'token-',
  }),
  withMethods((store, api = injectAPI(), confirmDialog$ = injectConfirmDeleteDialog$()) => {
    const load = rxMethod<{teamId: string | undefined} & PaginationDto>(
      pipe(
        tap(({teamId}) => patchState(store, {teamId}, setPending())),
        switchMap((query) =>
          api.get('/v1/api-token', {params: {query}}).pipe(
            tapResponse({
              next: (response) =>
                patchState(
                  store,
                  setAllEntities(response.data),
                  setTotalElements(response.numberOfItems),
                  setFulfilled(),
                ),
              error: (error) => patchState(store, setError(error)),
            }),
          ),
        ),
      ),
    );

    const reload = () => load({teamId: store.teamId(), ...store.pageable()});

    const revokeAfterConfirm = (request: () => Observable<unknown>) =>
      confirmDialog$(
        translate('apiToken.revoke.confirm'),
        translate('apiToken.revoke.description'),
      ).pipe(
        tap(() => patchState(store, setPending())),
        switchMap(() =>
          request().pipe(
            tapResponse({
              next: () => {
                toast.success(translate('apiToken.revoke.success'));
                reload();
              },
              error: (error) => {
                toast.error(translate('apiToken.revoke.error'));
                patchState(store, setError(error));
              },
            }),
          ),
        ),
      );

    return {
      load,
      reload,
      create: (body: BackendType['CreateApiTokenDto']) => api.post('/v1/api-token', {body}),
      rename: (body: BackendType['UpdateApiTokenDto']) => api.put('/v1/api-token', {body}),
      revoke: rxMethod<string>(
        switchMap((id) =>
          revokeAfterConfirm(() => api.delete('/v1/api-token/{id}', {params: {path: {id}}})),
        ),
      ),
      revokeAll: rxMethod<void>(
        switchMap(() => revokeAfterConfirm(() => api.delete('/v1/api-token', {}))),
      ),
    };
  }),
);
