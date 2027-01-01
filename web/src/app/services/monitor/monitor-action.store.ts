import {inject} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';

import {pipe, switchMap, tap} from 'rxjs';

import {translate} from '@jsverse/transloco';
import {tapResponse} from '@ngrx/operators';
import {patchState, signalStore, withMethods} from '@ngrx/signals';
import {rxMethod} from '@ngrx/signals/rxjs-interop';
import {toast} from '@spartan-ng/brain/sonner';

import {injectAPI} from '@app/api';
import {injectConfirmDeleteDialog$} from '@app/components';
import {SAVED} from '@app/form/form-changes';
import {InfiniteMonitorsStore, MonitorDetailStore, MonitorsSearchStore} from '@app/services';
import {setError, setFulfilled, setPending, withRequestStatus} from '@app/services/store-features';

export const MonitorActionStore = signalStore(
  withRequestStatus(),
  withMethods(
    (
      store,
      api = injectAPI(),
      router = inject(Router),
      relativeTo = inject(ActivatedRoute),
      confirmDialog$ = injectConfirmDeleteDialog$(),
      monitorsStore = inject(InfiniteMonitorsStore),
      monitorsSearchStore = inject(MonitorsSearchStore, {optional: true}),
      monitorDetailStore = inject(MonitorDetailStore, {optional: true}),
    ) => {
      const undelete = (id: string) =>
        api.delete('/v1/monitor/{id}/undo', {params: {path: {id}}}).pipe(
          tapResponse({
            next: (monitor) => {
              patchState(store, setFulfilled());

              monitorsStore.addMonitor(monitor);

              toast.success(translate('monitor.delete.restored', {name: monitor.name}));

              void router.navigate(['t', monitor.team.id, 'm', monitor.id]);
            },
            error: (error) => patchState(store, setError(error)),
          }),
        );

      return {
        start: rxMethod<string>(
          pipe(
            tap(() => patchState(store, setPending())),
            switchMap((id) =>
              api
                .put('/v1/monitor/{id}/start', {
                  params: {
                    path: {
                      id,
                    },
                  },
                })
                .pipe(
                  tapResponse({
                    next: (monitor) => {
                      patchState(store, setFulfilled());

                      monitorsStore.updateMonitor(monitor);
                      monitorsSearchStore?.updateMonitor(monitor);
                      monitorDetailStore?.updateMonitor(monitor);
                    },
                    error: (error) => patchState(store, setError(error)),
                  }),
                ),
            ),
          ),
        ),
        pause: rxMethod<string>(
          pipe(
            tap(() => patchState(store, setPending())),
            switchMap((id) =>
              api
                .put('/v1/monitor/{id}/pause', {
                  params: {
                    path: {
                      id,
                    },
                  },
                })
                .pipe(
                  tapResponse({
                    next: (monitor) => {
                      patchState(store, setFulfilled());

                      monitorsStore.updateMonitor(monitor);
                      monitorsSearchStore?.updateMonitor(monitor);
                      monitorDetailStore?.updateMonitor(monitor);
                    },
                    error: (error) => patchState(store, setError(error)),
                  }),
                ),
            ),
          ),
        ),
        maintenance: rxMethod<string>(
          pipe(
            tap(() => patchState(store, setPending())),
            switchMap((id) =>
              api
                .put('/v1/monitor/{id}/maintenance', {
                  params: {
                    path: {
                      id,
                    },
                  },
                })
                .pipe(
                  tapResponse({
                    next: (monitor) => {
                      patchState(store, setFulfilled());

                      monitorsStore.updateMonitor(monitor);
                      monitorsSearchStore?.updateMonitor(monitor);
                      monitorDetailStore?.updateMonitor(monitor);
                    },
                    error: (error) => patchState(store, setError(error)),
                  }),
                ),
            ),
          ),
        ),
        delete: rxMethod<string>(
          switchMap((id) =>
            confirmDialog$(
              translate('monitor.delete.confirm'),
              translate('monitor.delete.confirmDescription'),
              translate('general.delete'),
            ).pipe(
              tap(() => patchState(store, setPending())),
              switchMap(() =>
                api.delete('/v1/monitor/{id}', {params: {path: {id}}}).pipe(
                  tapResponse({
                    next: () => {
                      patchState(store, setFulfilled());

                      router.navigate(['..'], {relativeTo, info: SAVED}).then(() => {
                        monitorsStore.removeMonitor(id);
                        monitorsSearchStore?.removeMonitor(id);

                        toast.success(translate('monitor.delete.deleted'), {
                          action: {
                            label: translate('general.undo'),
                            onClick: () => undelete(id).subscribe(),
                          },
                        });
                      });
                    },
                    error: (error) => patchState(store, setError(error)),
                  }),
                ),
              ),
            ),
          ),
        ),
        clone: rxMethod<{id: string; teamId?: string}>(
          switchMap(({id, teamId}) =>
            api.put('/v1/monitor/{id}/clone', {params: {path: {id}}, body: {teamId}}).pipe(
              tapResponse({
                next: (it) => {
                  patchState(store, setFulfilled());
                  if (!teamId) {
                    monitorsStore.addMonitor(it);
                  }

                  toast.success(translate('monitor.cloneSuccess'));
                },
                error: (error) => patchState(store, setError(error)),
              }),
            ),
          ),
        ),
      };
    },
  ),
);
