import {inject} from '@angular/core';
import {FormArray} from '@angular/forms';

import {filter, forkJoin, mergeMap, pipe, switchMap, tap} from 'rxjs';

import {translate} from '@jsverse/transloco';
import {mapResponse, tapResponse} from '@ngrx/operators';
import {patchState, signalStore, withMethods} from '@ngrx/signals';
import {removeEntity, setAllEntities, updateEntity, withEntities} from '@ngrx/signals/entities';
import {rxMethod} from '@ngrx/signals/rxjs-interop';
import {BrnDialogRef} from '@spartan-ng/brain/dialog';
import {toast} from '@spartan-ng/brain/sonner';

import {BackendType, injectAPI} from '@app/api';
import {injectConfirmDeleteDialog$} from '@app/components';
import {
  PaginationDto,
  setError,
  setFulfilled,
  setPending,
  setTotalElements,
  withPaginatedTable,
  withRequestStatus,
} from '@app/services/store-features';

import {TeamInvitesStore} from './team-invites.store';

export const TeamUsersStore = signalStore(
  {providedIn: 'root'},
  withRequestStatus(),
  withEntities<BackendType['TeamUserResponse']>(),
  withPaginatedTable<BackendType['TeamUserResponse']>({
    columnsToDisplay: ['id.user.name', 'role', 'invitedBy.name', 'createdAt', 'actions'],
    defaultSortBy: 'id.user.name',
  }),
  withMethods(
    (
      store,
      api = injectAPI(),
      confirmDialog$ = injectConfirmDeleteDialog$(),
      teamInvitesStore = inject(TeamInvitesStore),
    ) => ({
      load: rxMethod<{teamId: string | undefined} & PaginationDto>(
        pipe(
          filter(({teamId}) => !!teamId),
          tap(() => patchState(store, setPending())),
          switchMap(({teamId, ...query}) =>
            api
              .get('/v1/team/{teamId}/user', {
                params: {
                  path: {
                    teamId: teamId!!,
                  },
                  query,
                },
              })
              .pipe(
                tapResponse({
                  next: (response) =>
                    patchState(
                      store,
                      setAllEntities(response.data, {
                        selectId: (it) => it.user.id,
                      }),
                      setTotalElements(response.numberOfItems),
                      setFulfilled(),
                    ),
                  error: (error) => patchState(store, setError(error)),
                }),
              ),
          ),
        ),
      ),
      invite: rxMethod<{
        dialogRef: BrnDialogRef;
        membersForm: FormArray;
        teamId: string;
        members: {
          role: BackendType['InviteTeamUserDto']['role'];
          email: string;
        }[];
      }>(
        pipe(
          tap(() => patchState(store, setPending())),
          switchMap(({teamId, members, dialogRef, membersForm}) =>
            forkJoin(
              members.map((member, index) =>
                api
                  .post('/v1/team/{teamId}/user', {
                    params: {
                      path: {
                        teamId,
                      },
                    },
                    body: {
                      role: member.role,
                      email: member.email,
                    },
                  })
                  .pipe(
                    mapResponse({
                      next: () => {
                        toast.success(translate('team.inviteDialog.sent', {email: member.email}));
                        return true;
                      },
                      error: (error: any) => {
                        const {code, codeName} = error?.error ?? {};
                        const reason =
                          codeName === 'NOT_FOUND'
                            ? 'mailNotFound'
                            : code === 429
                              ? 'rateLimitExceeded'
                              : codeName === 'PERSONAL_TEAM'
                                ? 'personalTeam'
                                : codeName === 'ALREADY_IN_TEAM'
                                  ? 'alreadyInTeam'
                                  : 'unknownError';
                        membersForm.controls[index]!.setErrors({[reason]: true});

                        return false;
                      },
                    }),
                  ),
              ),
            ).pipe(
              tapResponse({
                next: (statuses) => {
                  patchState(store, setFulfilled());

                  if (statuses.every((it) => it)) {
                    dialogRef.close();
                  } else {
                    // From the end, because removing one moves all behind it
                    for (let index = statuses.length - 1; index >= 0; index--) {
                      if (statuses[index]) membersForm.removeAt(index);
                    }
                  }

                  teamInvitesStore.load({
                    teamId: teamInvitesStore.teamId(),
                    ...teamInvitesStore.pageable(),
                  });
                },
                error: () => patchState(store, setFulfilled()),
              }),
            ),
          ),
        ),
      ),
      setRole: rxMethod<{teamId: string} & BackendType['UpdateTeamUserDto']>(
        pipe(
          tap(() => patchState(store, setPending())),
          mergeMap(({teamId, ...body}) =>
            api.put('/v1/team/{teamId}/user', {params: {path: {teamId}}, body}).pipe(
              tapResponse({
                next: ({role}) => {
                  patchState(
                    store,
                    updateEntity(
                      {id: body.userId, changes: {role}},
                      {selectId: (it) => it.user.id},
                    ),
                    setFulfilled(),
                  );
                  toast.success(translate('team.members.roleChanged'));
                },
                error: (error) => {
                  // A new object, so that the select shows the old role again
                  patchState(
                    store,
                    updateEntity({id: body.userId, changes: {}}, {selectId: (it) => it.user.id}),
                    setError(error),
                  );
                  toast.error(translate('team.members.error'));
                },
              }),
            ),
          ),
        ),
      ),
      remove: rxMethod<{teamId: string; userId: string; name: string}>(
        switchMap(({teamId, userId, name}) =>
          confirmDialog$(
            translate('team.members.removeConfirm', {name}),
            translate('team.members.removeConfirmDescription'),
            translate('team.members.remove'),
          ).pipe(
            tap(() => patchState(store, setPending())),
            switchMap(() =>
              api
                .delete('/v1/team/{teamId}/user/{userId}', {params: {path: {teamId, userId}}})
                .pipe(
                  tapResponse({
                    next: () => {
                      patchState(
                        store,
                        removeEntity(userId),
                        setTotalElements(store.totalElements() - 1),
                        setFulfilled(),
                      );
                      toast.success(translate('team.members.removed', {name}));
                    },
                    error: (error) => {
                      patchState(store, setError(error));
                      toast.error(translate('team.members.error'));
                    },
                  }),
                ),
            ),
          ),
        ),
      ),
    }),
  ),
);
