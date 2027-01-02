import {computed, inject} from '@angular/core';

import {filter, forkJoin, map, merge, pipe, shareReplay, switchMap, tap, timer} from 'rxjs';

import {tapResponse} from '@ngrx/operators';
import {patchState, signalStore, withComputed, withMethods, withState} from '@ngrx/signals';
import {rxMethod} from '@ngrx/signals/rxjs-interop';

import {BackendType, injectAPI} from '@app/api';

import {PushService} from '../push.service';
import {setError, setFulfilled, setPending, withRequestStatus} from '../store-features';

const SIZE = 100;
const REFRESH_INTERVAL_MS = 60_000;

export interface Outage {
  /** Check that found it */
  id: string;
  title?: string;
  message?: string;
  start: number;
  /** Missing while the monitor is still down */
  end?: number;
}

/** Latest status changes of one monitor and the outages between them, newest first */
export const StatusChangesStore = signalStore(
  withState<{
    changes: BackendType['CheckResultResponse'][];
    /** Outages before this time may be missing */
    completeSince: number;
  }>({
    changes: [],
    completeSince: 0,
  }),
  withRequestStatus(),
  withComputed(({changes, error}) => ({
    /** Without this, a failed request would look like a monitor that was never down */
    isUnavailable: computed(() => !!error() && changes().length === 0),
    outages: computed(() =>
      changes().flatMap((change, index): Outage[] => {
        if (change.status !== 'DOWN') {
          return [];
        }
        const next = changes()[index - 1];
        return [
          {
            ...{id: change.id, title: change.title, message: change.message},
            start: Date.parse(change.createdAt),
            end: next && Date.parse(next.createdAt),
          },
        ];
      }),
    ),
  })),
  withMethods((store, api = injectAPI(), pushService = inject(PushService)) => ({
    load: rxMethod<string>(
      pipe(
        tap(() => patchState(store, setPending(), {changes: [], completeSince: 0})),
        switchMap((monitorId) => {
          // Old checks are deleted after a while. Only the first check of a monitor has no check before it
          const retainedSince$ = api
            .get('/v1/check-result', {
              params: {query: {monitorId, page: 0, size: 1, sort: ['createdAt_asc']}},
            })
            .pipe(
              map(({data: [oldest]}) =>
                (oldest?.previousStatus ?? 'PENDING') === 'PENDING'
                  ? 0
                  : Date.parse(oldest.createdAt),
              ),
              shareReplay(1),
            );

          return merge(
            timer(0, REFRESH_INTERVAL_MS),
            pushService.reconnected$,
            pushService.checkResults$.pipe(
              filter((it) => it.monitor.id === monitorId && it.status !== it.previousStatus),
            ),
          ).pipe(
            switchMap(() =>
              forkJoin([
                api.get('/v1/check-result', {
                  params: {
                    query: {
                      ...{monitorId, onlyChanges: true},
                      ...{page: 0, size: SIZE, sort: ['createdAt_desc']},
                    },
                  },
                }),
                retainedSince$,
              ]).pipe(
                tapResponse({
                  next: ([response, retainedSince]) =>
                    patchState(store, setFulfilled(), {
                      // A running check does not say anything yet
                      changes: response.data.filter((it) => it.status !== 'PENDING'),
                      completeSince:
                        response.numberOfItems > SIZE
                          ? Date.parse(response.data[SIZE - 1].createdAt)
                          : retainedSince,
                    }),
                  error: (error) => patchState(store, setError(error)),
                }),
              ),
            ),
          );
        }),
      ),
    ),
  })),
);
