import {Injector, Signal, inject, isSignal} from '@angular/core';
import {takeUntilDestroyed, toObservable} from '@angular/core/rxjs-interop';

import {
  Subject,
  auditTime,
  defer,
  finalize,
  map,
  merge,
  mergeMap,
  of,
  pipe,
  switchMap,
  tap,
  timer,
  withLatestFrom,
} from 'rxjs';

import {tapResponse} from '@ngrx/operators';
import {patchState, signalStore, withHooks, withMethods, withState} from '@ngrx/signals';
import {removeAllEntities, setAllEntities, withEntities} from '@ngrx/signals/entities';
import {rxMethod} from '@ngrx/signals/rxjs-interop';

import {BackendType, injectAPI} from '@app/api';
import {
  PaginationDto,
  setError,
  setFulfilled,
  setPending,
  setTotalElements,
  withPaginatedTable,
  withRequestStatus,
} from '@app/services/store-features';

import {PushService} from '../push.service';
import {newestCheckResults, reconcileCheckResults} from './check-results.util';

type CheckResult = BackendType['CheckResultResponse'];
type MinCheckResult = BackendType['CheckResultMinResponse'];
type CheckResultsQuery = {
  teamId?: string;
  monitorId?: string;
  onlyChanges: boolean;
  hasNotification?: boolean;
  statuses?: CheckResult['status'][];
  start?: string;
  end?: string;
} & PaginationDto;

const CACHE_DURATION_MS = 60_000;
const PAGE_SIZE = 22;
const MAX_CONCURRENT_CHECK_RESULT_LOADS = 4;
/** Keeps the address of the request short */
const MONITORS_PER_REQUEST = 50;
// At most one reload per interval; unlike a debounce, a steady stream of updates cannot starve it.
const REFRESH_INTERVAL_MS = 1_000;

function matchesQuery(result: CheckResult, query: CheckResultsQuery): boolean {
  return (
    inQueryScope(result, query) &&
    (!query.onlyChanges || result.status !== result.previousStatus) &&
    (!query.statuses?.length || query.statuses.includes(result.status)) &&
    (!query.start || Date.parse(result.createdAt) >= Date.parse(query.start)) &&
    (!query.end || Date.parse(result.createdAt) <= Date.parse(query.end))
  );
}

function inQueryScope(
  item: {monitor: {id: string}; team: {id: string}},
  query: CheckResultsQuery,
): boolean {
  return query.monitorId !== undefined
    ? item.monitor.id === query.monitorId
    : query.teamId === undefined || item.team.id === query.teamId;
}

/** Whether only the page differs */
function isSameList(a: CheckResultsQuery, b: CheckResultsQuery): boolean {
  const list = (query: CheckResultsQuery) => JSON.stringify({...query, page: 0});
  return list(a) === list(b);
}

function sortKeyChanged(previous: CheckResult, next: CheckResult, sortBy: string): boolean {
  const key = sortBy as keyof CheckResult;
  return JSON.stringify(previous[key]) !== JSON.stringify(next[key]);
}

export const CheckResultsStore = signalStore(
  withState<{
    monitorId: string | undefined;
    teamId: string | undefined;
    showDuplicates: boolean;
    /** Page of the rows, which is the previous one until the requested page is there */
    shownPage: number;
  }>({
    monitorId: undefined,
    teamId: undefined,
    showDuplicates: true,
    shownPage: 0,
  }),
  withRequestStatus(),
  withEntities<CheckResult>(),
  withPaginatedTable<CheckResult>({
    paramPrefix: 'checks.',
    columnsToDisplay: ['status', 'createdAt', 'title', 'actions'],
    defaultSortBy: 'createdAt',
    defaultSortDirection: 'desc',
  }),
  withMethods((store, api = injectAPI(), pushService = inject(PushService)) => {
    let activeQuery: CheckResultsQuery | undefined;
    // Pushes not yet covered by an applied snapshot, from the query start or the last applied snapshot on.
    let pendingUpdates: Map<string, CheckResult> | undefined;
    // Reloads the current page when a live update cannot be applied locally.
    const refresh$ = new Subject<void>();

    const isLivePage = () =>
      store.page() === 0 && store.sortBy() === 'createdAt' && store.sortDirection() === 'desc';

    return {
      setShowDuplicates: rxMethod<boolean | null>(
        tap((showDuplicates) => patchState(store, {showDuplicates: showDuplicates ?? false})),
      ),
      addCheckResult: rxMethod<CheckResult>(
        tap((checkResult) => {
          const query = activeQuery;
          if (!query) return;
          const existing = store.entityMap()[checkResult.id];
          if (checkResult.status === 'PENDING' && existing && existing.status !== 'PENDING') return;
          pendingUpdates?.set(checkResult.id, checkResult);

          if (existing) {
            const matches = matchesQuery(checkResult, query);
            // Update in place on historical pages too, without changing their order.
            patchState(
              store,
              setAllEntities(
                store
                  .entities()
                  .flatMap((result) =>
                    result.id === checkResult.id ? (matches ? [checkResult] : []) : [result],
                  ),
              ),
            );
            // The backend decides which result refills the page or where the moved row belongs.
            if (!matches || sortKeyChanged(existing, checkResult, store.sortBy())) refresh$.next();
          } else if (isLivePage() && matchesQuery(checkResult, query)) {
            if (query.hasNotification === undefined) {
              // Rows of another page are about to be replaced, the response then includes this result
              if (store.shownPage() !== 0) return;
              patchState(
                store,
                setAllEntities(
                  newestCheckResults([checkResult, ...store.entities()], store.size()),
                ),
              );
            } else if (!query.hasNotification) {
              // Only the backend knows whether it has a notification. Pushes are sent after commit, so a reload
              // sees it. ("Include" tables reload on the notification push instead.)
              refresh$.next();
            }
          }
        }),
      ),
      refreshOnNotification: rxMethod<BackendType['NotificationResponse']>(
        tap((notification) => {
          const query = activeQuery;
          // Its check result now has a notification, which changes membership in notification-filtered tables.
          if (
            query?.hasNotification !== undefined &&
            inQueryScope(notification, query) &&
            (query.hasNotification || store.entityMap()[notification.checkResultId])
          ) {
            refresh$.next();
          }
        }),
      ),
      load: rxMethod<CheckResultsQuery>(
        pipe(
          tap((query) => {
            const isOtherPage = activeQuery !== undefined && isSameList(activeQuery, query);
            activeQuery = query;
            // Collect pushes from now on, the first snapshot may not contain them yet.
            pendingUpdates = new Map();
            // The rows stay until the other page of the same list is there
            patchState(store, setPending(), isOtherPage ? {} : removeAllEntities(), {
              monitorId: query.monitorId,
              teamId: query.teamId,
              shownPage: isOtherPage ? store.shownPage() : query.page,
            });
          }),
          switchMap((query) =>
            merge(
              timer(0, CACHE_DURATION_MS),
              pushService.reconnected$,
              refresh$.pipe(auditTime(REFRESH_INTERVAL_MS)),
            ).pipe(
              switchMap(() =>
                defer(() => {
                  // Reuse the map of a cancelled request so none of its pushes are lost.
                  const updates = pendingUpdates ?? new Map<string, CheckResult>();
                  pendingUpdates = updates;
                  return api.get('/v1/check-result', {params: {query}}).pipe(
                    tapResponse({
                      next: (response) => {
                        const snapshotIds = new Set(response.data.map((result) => result.id));
                        const liveUpdates = [...updates.values()].filter((result) =>
                          isLivePage() && query.hasNotification === undefined
                            ? true
                            : snapshotIds.has(result.id),
                        );
                        let results = reconcileCheckResults(
                          response.data,
                          store.entities(),
                          liveUpdates,
                        ).filter((result) => matchesQuery(result, query));
                        if (isLivePage()) results = newestCheckResults(results, query.size);
                        patchState(
                          store,
                          setAllEntities(results),
                          setTotalElements(response.numberOfItems),
                          setFulfilled(),
                          {shownPage: query.page},
                        );
                        // Pushes from here on are newer than this snapshot. A failed or cancelled request
                        // keeps the map, so the next request still reconciles them.
                        if (pendingUpdates === updates) pendingUpdates = undefined;
                      },
                      error: (error) =>
                        patchState(
                          store,
                          setError(error),
                          // Rows of another page would look like the requested one
                          store.shownPage() === query.page ? {} : removeAllEntities(),
                          {shownPage: query.page},
                        ),
                    }),
                  );
                }),
              ),
            ),
          ),
        ),
      ),
    };
  }),
  withHooks({
    onInit(store, pushService = inject(PushService)) {
      store.addCheckResult(pushService.checkResults$);
      store.refreshOnNotification(pushService.notifications$);
    },
  }),
);

export const LastCheckResultsStore = signalStore(
  {providedIn: 'root'},
  withState<{
    resultsMap: Map<string, MinCheckResult[]>;
    loading: Set<string>;
    cacheTimestamps: Map<string, number>;
  }>({
    resultsMap: new Map(),
    loading: new Set<string>(),
    cacheTimestamps: new Map(),
  }),
  withMethods((store, api = injectAPI(), pushService = inject(PushService)) => {
    const inFlightUpdates = new Map<string, Map<string, MinCheckResult>>();
    const refreshAfterLoad = new Set<string>();
    // Bumped on reconnect; responses to requests started before it must not mark their monitor fresh.
    let cacheGeneration = 0;

    const loadAll = rxMethod<string[] | {monitorIds: string[]; force: boolean}>(
      pipe(
        map((request) => (Array.isArray(request) ? {monitorIds: request, force: false} : request)),
        mergeMap(({monitorIds, force}) => {
          const idsToLoad = [...new Set(monitorIds)].filter((monitorId) => {
            if (store.loading().has(monitorId)) {
              if (force && inFlightUpdates.has(monitorId)) refreshAfterLoad.add(monitorId);
              return false;
            }
            const timestamp = store.cacheTimestamps().get(monitorId);
            return force || timestamp === undefined || Date.now() - timestamp >= CACHE_DURATION_MS;
          });
          patchState(store, ({loading}) => ({loading: new Set([...loading, ...idsToLoad])}));
          const batches = Math.ceil(idsToLoad.length / MONITORS_PER_REQUEST);
          return Array.from({length: batches}, (_, index) =>
            idsToLoad.slice(index * MONITORS_PER_REQUEST, (index + 1) * MONITORS_PER_REQUEST),
          );
        }),
        // Apply the concurrency limit across all callers, including queued monitors.
        mergeMap(
          (monitorIds) =>
            defer(() => {
              const generation = cacheGeneration;
              monitorIds.forEach((monitorId) => inFlightUpdates.set(monitorId, new Map()));
              return api
                .get('/v1/check-result/latest', {params: {query: {monitorIds, size: PAGE_SIZE}}})
                .pipe(
                  tapResponse({
                    next: (response) => {
                      const loaded = new Map(response.map((it) => [it.monitorId, it.checkResults]));
                      patchState(store, (state) => {
                        const resultsMap = new Map(state.resultsMap);
                        const cacheTimestamps = new Map(state.cacheTimestamps);
                        for (const monitorId of monitorIds) {
                          resultsMap.set(
                            monitorId,
                            newestCheckResults(
                              reconcileCheckResults(
                                loaded.get(monitorId) ?? [],
                                resultsMap.get(monitorId) ?? [],
                                inFlightUpdates.get(monitorId)?.values() ?? [],
                              ),
                              PAGE_SIZE,
                            ),
                          );
                          if (generation === cacheGeneration) {
                            cacheTimestamps.set(monitorId, Date.now());
                          }
                        }
                        return {resultsMap, cacheTimestamps};
                      });
                    },
                    error: () => {
                      // Keep the last snapshot; the next refresh will retry these monitors.
                    },
                  }),
                  finalize(() => {
                    monitorIds.forEach((monitorId) => inFlightUpdates.delete(monitorId));
                    patchState(store, ({loading}) => {
                      const remaining = new Set(loading);
                      monitorIds.forEach((monitorId) => remaining.delete(monitorId));
                      return {loading: remaining};
                    });
                    const outdated = monitorIds.filter((it) => refreshAfterLoad.delete(it));
                    if (outdated.length > 0) loadAll({monitorIds: outdated, force: true});
                  }),
                );
            }),
          MAX_CONCURRENT_CHECK_RESULT_LOADS,
        ),
      ),
    );

    return {
      loadAll,
      // Pushes may have been missed while disconnected, so cached monitors must reload on their next use.
      invalidateCache: rxMethod<void>(
        tap(() => {
          cacheGeneration++;
          patchState(store, {cacheTimestamps: new Map()});
        }),
      ),
      addCheckResult: rxMethod<CheckResult>(
        tap((checkResult) => {
          const monitorId = checkResult.monitor.id;
          const current = store.resultsMap().get(monitorId) ?? [];
          const existing = current.find((result) => result.id === checkResult.id);
          if (checkResult.status === 'PENDING' && existing && existing.status !== 'PENDING') return;
          inFlightUpdates.get(monitorId)?.set(checkResult.id, checkResult);
          patchState(store, ({resultsMap}) => ({
            resultsMap: new Map(resultsMap).set(
              monitorId,
              newestCheckResults(
                [checkResult, ...current.filter((result) => result.id !== checkResult.id)],
                PAGE_SIZE,
              ),
            ),
          }));
        }),
      ),
      // Refresh only while the calling component is alive; the store itself is root-scoped.
      watch(monitorIds: string[] | Signal<string[]>): void {
        const injector = inject(Injector);
        const ids$ = isSignal(monitorIds) ? toObservable(monitorIds, {injector}) : of(monitorIds);
        merge(
          ids$.pipe(map((ids) => ({monitorIds: ids, force: false}))),
          merge(timer(CACHE_DURATION_MS, CACHE_DURATION_MS), pushService.reconnected$).pipe(
            withLatestFrom(ids$),
            map(([, ids]) => ({monitorIds: ids, force: true})),
          ),
        )
          .pipe(takeUntilDestroyed())
          .subscribe((request) => loadAll(request));
      },
    };
  }),
  withHooks({
    onInit(store, pushService = inject(PushService)) {
      store.addCheckResult(pushService.checkResults$);
      store.invalidateCache(pushService.reconnected$);
    },
  }),
);
