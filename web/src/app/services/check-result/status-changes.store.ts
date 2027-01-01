import {computed, inject} from '@angular/core';

import {filter, merge, pipe, switchMap, tap, timer} from 'rxjs';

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
  withComputed(({changes}) => ({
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
        switchMap((monitorId) =>
          merge(
            timer(0, REFRESH_INTERVAL_MS),
            pushService.connected$,
            pushService.checkResults$.pipe(
              filter((it) => it.monitor.id === monitorId && it.status !== it.previousStatus),
            ),
          ).pipe(
            switchMap(() =>
              api
                .get('/v1/check-result', {
                  params: {
                    query: {
                      ...{monitorId, onlyChanges: true},
                      ...{page: 0, size: SIZE, sort: ['createdAt_desc']},
                    },
                  },
                })
                .pipe(
                  tapResponse({
                    next: (response) =>
                      patchState(store, setFulfilled(), {
                        // A running check does not say anything yet
                        changes: response.data.filter((it) => it.status !== 'PENDING'),
                        completeSince:
                          response.numberOfItems > SIZE
                            ? Date.parse(response.data[SIZE - 1].createdAt)
                            : 0,
                      }),
                    error: (error) => patchState(store, setError(error)),
                  }),
                ),
            ),
          ),
        ),
      ),
    ),
  })),
);
