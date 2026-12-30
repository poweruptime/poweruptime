import {Observable, catchError, exhaustMap, forkJoin, map, of, pipe, switchMap, tap} from 'rxjs';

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
  withSelection,
} from '@app/services/store-features';

export const ApiTokensStore = signalStore(
  // Without a team the tokens of the user are loaded
  withState<{teamId: string | undefined}>({teamId: undefined}),
  withRequestStatus(),
  withEntities<BackendType['ApiTokenResponse']>(),
  withPaginatedTable<BackendType['ApiTokenResponse']>({
    columnsToDisplay: [
      'select',
      'name',
      'team.name',
      'lastUsedAt',
      'expiresAt',
      'createdAt',
      'actions',
    ],
    defaultSortBy: 'createdAt',
    defaultSortDirection: 'desc',
    paramPrefix: 'token-',
  }),
  withSelection<BackendType['ApiTokenResponse']>({}),
  withMethods((store, api = injectAPI(), confirmDialog$ = injectConfirmDeleteDialog$()) => {
    const load = rxMethod<{teamId: string | undefined} & PaginationDto>(
      pipe(
        tap(({teamId}) => patchState(store, {teamId}, setPending())),
        switchMap((query) =>
          api.get('/v1/api-token', {params: {query}}).pipe(
            tapResponse({
              next: ({data, numberOfItems}) => {
                const lastPage = Math.max(Math.ceil(numberOfItems / query.size) - 1, 0);
                if (query.page > lastPage) {
                  // The last token of the page was revoked, changing the page loads again
                  store.setPage(lastPage);
                  return;
                }
                patchState(
                  store,
                  setAllEntities(data),
                  // Tokens that are no longer visible must not be revoked with the selection
                  {selection: data.filter((it) => store.isSelected(it))},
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

    const reload = () => load({teamId: store.teamId(), ...store.pageable()});

    const revokeAfterConfirm = (
      key:
        | 'apiToken.revoke'
        | 'apiToken.revokeSelection'
        | 'apiToken.revokeAll'
        | 'apiToken.revokeAllOfTeam',
      request: () => Observable<unknown>,
    ) =>
      confirmDialog$(translate(`${key}.confirm`), translate(`${key}.description`)).pipe(
        tap(() => patchState(store, setPending())),
        switchMap(() =>
          request().pipe(
            tapResponse({
              next: () => {
                toast.success(translate(`${key}.success`));
                reload();
              },
              error: () => {
                toast.error(translate(`${key}.error`));
                // Some of the tokens may be revoked nevertheless
                reload();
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
      // Ignores further clicks until a revocation is finished, instead of losing its result
      revoke: rxMethod<string>(
        exhaustMap((id) =>
          revokeAfterConfirm('apiToken.revoke', () =>
            api.delete('/v1/api-token/{id}', {params: {path: {id}}}),
          ),
        ),
      ),
      revokeAll: rxMethod<void>(
        exhaustMap(() =>
          revokeAfterConfirm(
            store.teamId() ? 'apiToken.revokeAllOfTeam' : 'apiToken.revokeAll',
            () => api.delete('/v1/api-token', {params: {query: {teamId: store.teamId()}}}),
          ),
        ),
      ),
      revokeSelection: rxMethod<void>(
        exhaustMap(() => {
          // The selection can change while the dialog is open
          const selection = store.selection();
          return revokeAfterConfirm('apiToken.revokeSelection', () =>
            forkJoin(
              selection.map(({id}) =>
                api.delete('/v1/api-token/{id}', {params: {path: {id}}}).pipe(
                  map(() => true),
                  // A failed revocation must not cancel the other ones
                  catchError(() => of(false)),
                ),
              ),
            ).pipe(
              tap((revoked) => {
                if (revoked.includes(false)) {
                  throw new Error('Could not revoke all selected API tokens');
                }
              }),
            ),
          );
        }),
      ),
    };
  }),
);
