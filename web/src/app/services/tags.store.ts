import {pipe, switchMap, tap} from 'rxjs';

import {tapResponse} from '@ngrx/operators';
import {patchState, signalStore, withMethods} from '@ngrx/signals';
import {setAllEntities, withEntities} from '@ngrx/signals/entities';
import {rxMethod} from '@ngrx/signals/rxjs-interop';

import {BackendType, injectAPI} from '@app/api';
import {
  debounceTyping,
  setError,
  setFulfilled,
  setPending,
  withRequestStatus,
} from '@app/services/store-features';

export const TagsStore = signalStore(
  withRequestStatus(),
  withEntities<BackendType['TagDto']>(),
  withMethods((store, api = injectAPI()) => ({
    load: rxMethod<{
      teamId?: string;
      name?: string;
      page?: number;
      size?: number;
    }>(
      pipe(
        tap(() => patchState(store, setPending())),
        debounceTyping(({name}) => name),
        switchMap((query) =>
          api
            .get('/v1/tag', {
              params: {
                query: {
                  ...query,
                  page: query.page ?? 0,
                  size: query.size ?? 10,
                  sort: ['name_asc'],
                },
              },
            })
            .pipe(
              tapResponse({
                next: (response) =>
                  patchState(
                    store,
                    setAllEntities(response.data, {selectId: (it) => it.name}),
                    setFulfilled(),
                  ),
                error: (error) => patchState(store, setError(error)),
              }),
            ),
        ),
      ),
    ),
  })),
);
