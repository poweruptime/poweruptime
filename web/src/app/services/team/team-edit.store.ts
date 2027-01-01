import {inject} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';

import {distinctUntilChanged, filter, pipe, switchMap, tap} from 'rxjs';

import {translate} from '@jsverse/transloco';
import {tapResponse} from '@ngrx/operators';
import {patchState, signalStore, withMethods, withState} from '@ngrx/signals';
import {rxMethod} from '@ngrx/signals/rxjs-interop';
import {toast} from '@spartan-ng/brain/sonner';

import {BackendType, injectAPI} from '@app/api';
import {injectConfirmDeleteDialog$} from '@app/components/_dialog/confirm-dialog';
import {SAVED} from '@app/form/form-changes';
import {setError, setFulfilled, setPending, withRequestStatus} from '@app/services/store-features';

import {SelectedTeamStore} from './selected-team.store';

export const TeamEditStore = signalStore(
  withRequestStatus(),
  withState<{
    team: BackendType['TeamMaxResponse'] | undefined;
  }>({
    team: undefined,
  }),
  withMethods(
    (
      store,
      router = inject(Router),
      relativeTo = inject(ActivatedRoute),
      api = injectAPI(),
      selectedTeamStore = inject(SelectedTeamStore),
      confirmDialog$ = injectConfirmDeleteDialog$(),
    ) => {
      const undoDelete = (id: string) =>
        // The page is already left
        api.delete('/v1/team/{id}/undo', {params: {path: {id}}}).subscribe({
          next: (team) => {
            selectedTeamStore.updateTeam(team);
            toast.success(translate('team.delete.restored', {name: team.name}));
            void router.navigate(['/t', team.id, 'edit']);
          },
          error: () => toast.error(translate('team.saveError')),
        });

      return {
        loadById: rxMethod<string | undefined>(
          pipe(
            filter((it): it is string => !!it),
            distinctUntilChanged(),
            tap(() => patchState(store, setPending(), {team: undefined})),
            switchMap((id) =>
              api
                .get('/v1/team/{id}', {
                  params: {
                    path: {
                      id,
                    },
                  },
                })
                .pipe(
                  tapResponse({
                    next: (team) => patchState(store, {team}, setFulfilled()),
                    error: (error) => patchState(store, setError(error)),
                  }),
                ),
            ),
          ),
        ),
        create: rxMethod<BackendType['CreateTeamDto']>(
          pipe(
            tap(() => patchState(store, setPending())),
            switchMap((body) =>
              api.post('/v1/team', {body}).pipe(
                tapResponse({
                  next: (team) => {
                    selectedTeamStore.updateTeam(team);
                    patchState(store, setFulfilled());
                    toast.success(translate('team.create.created', {name: team.name}));
                    void router.navigate(['../', team.id], {relativeTo, info: SAVED});
                  },
                  error: (error) => {
                    patchState(store, setError(error));
                    toast.error(translate('team.saveError'));
                  },
                }),
              ),
            ),
          ),
        ),
        update: rxMethod<BackendType['UpdateTeamDto']>(
          pipe(
            tap(() => patchState(store, setPending())),
            switchMap((body) =>
              api.put('/v1/team', {body}).pipe(
                tapResponse({
                  next: (team) => {
                    selectedTeamStore.updateTeam(team);
                    patchState(store, {team}, setFulfilled());
                    toast.success(translate('team.saved'));
                  },
                  error: (error) => {
                    patchState(store, setError(error));
                    toast.error(translate('team.saveError'));
                  },
                }),
              ),
            ),
          ),
        ),
        delete: rxMethod<BackendType['TeamMaxResponse']>(
          switchMap(({id, name}) =>
            confirmDialog$(
              translate('team.delete.confirm', {name}),
              translate('team.delete.confirmDescription'),
              translate('general.delete'),
            ).pipe(
              tap(() => patchState(store, setPending())),
              switchMap(() =>
                api.delete('/v1/team/{id}', {params: {path: {id}}}).pipe(
                  tapResponse({
                    next: () => {
                      patchState(store, setFulfilled());
                      void router.navigate(['/t'], {info: SAVED}).then(() => {
                        selectedTeamStore.forgetTeam(id);
                      });
                      toast.success(translate('team.delete.deleted', {name}), {
                        action: {label: translate('general.undo'), onClick: () => undoDelete(id)},
                      });
                    },
                    error: (error) => {
                      patchState(store, setError(error));
                      toast.error(translate('team.saveError'));
                    },
                  }),
                ),
              ),
            ),
          ),
        ),
      };
    },
  ),
);
