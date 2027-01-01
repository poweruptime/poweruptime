import {inject} from '@angular/core';
import {Router} from '@angular/router';

import {pipe, switchMap, tap} from 'rxjs';

import {translate} from '@jsverse/transloco';
import {tapResponse} from '@ngrx/operators';
import {patchState, signalStore, withMethods} from '@ngrx/signals';
import {rxMethod} from '@ngrx/signals/rxjs-interop';
import {toast} from '@spartan-ng/brain/sonner';

import {BackendType, injectAPI} from '@app/api';
import {SAVED} from '@app/form/form-changes';

import {setError, setFulfilled, setPending, withRequestStatus} from '../store-features';
import {InfiniteMonitorsStore, MonitorDetailStore, MonitorsSearchStore} from './';

export const MonitorEditStore = signalStore(
  withRequestStatus(),
  withMethods(
    (
      store,
      router = inject(Router),
      api = injectAPI(),
      monitorDetailStore = inject(MonitorDetailStore),
      monitorsStore = inject(InfiniteMonitorsStore),
      monitorsSearchStore = inject(MonitorsSearchStore, {optional: true}),
    ) => ({
      create: rxMethod<BackendType['CreateMonitorDto']>(
        pipe(
          tap(() => patchState(store, setPending())),
          switchMap((body) =>
            api.post('/v1/monitor', {body}).pipe(
              tapResponse({
                next: (monitor) => {
                  patchState(store, setFulfilled());
                  monitorDetailStore.updateMonitor(monitor);
                  monitorsStore.addMonitor(monitor);
                  toast.success(translate('monitor.edit.created', {name: monitor.name}));

                  void router.navigate(['/t', monitor.team.id, 'm', monitor.id], {info: SAVED});
                },
                error: (error) => {
                  patchState(store, setError(error));
                  toast.error(translate('monitor.edit.error'));
                },
              }),
            ),
          ),
        ),
      ),
      update: rxMethod<{body: BackendType['UpdateMonitorDto']; onSuccess: () => void}>(
        pipe(
          tap(() => patchState(store, setPending())),
          switchMap(({body, onSuccess}) =>
            api.put('/v1/monitor', {body}).pipe(
              tapResponse({
                next: (monitor) => {
                  patchState(store, setFulfilled());
                  monitorDetailStore.updateMonitor(monitor);
                  monitorsStore.updateMonitor(monitor);
                  monitorsSearchStore?.updateMonitor(monitor);
                  toast.success(translate('monitor.edit.saved'));
                  onSuccess();
                },
                error: (error) => {
                  patchState(store, setError(error));
                  toast.error(translate('monitor.edit.error'));
                },
              }),
            ),
          ),
        ),
      ),
    }),
  ),
);
