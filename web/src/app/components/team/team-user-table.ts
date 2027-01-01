import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';

import {HlmPaginator, HlmPaginatorImports} from '@dafnik/paginator';
import {HlmSort, HlmSortImports} from '@dafnik/sort';
import {HlmDataTableImports} from '@dafnik/table';
import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {InitialsPipe} from '@spartan-ng/brain/avatar';
import {HlmAvatarImports} from '@spartan-ng/helm/avatar';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmDialogService} from '@spartan-ng/helm/dialog';
import {HlmSelectImports} from '@spartan-ng/helm/select';
import {HlmTableContainer} from '@spartan-ng/helm/table';

import {BackendType} from '@app/api';
import {TableLoadingBar} from '@app/components';
import {SettingsCard} from '@app/components/settings';
import {RelativeTimeWithTooltip} from '@app/pipes';
import {ProfileStore, TeamUsersStore} from '@app/services';
import {injectLabel} from '@app/util';

import {TeamInviteDialog} from '../_dialog/team-invite-dialog';

@Component({
  template: `
    <pu-settings-card
      [title]="'team.members.title' | transloco"
      [description]="'team.members.description' | transloco"
      icon="bootstrapPeople">
      <button id="team-invite" (click)="openInviteDialog()" action hlmBtn size="sm" type="button">
        <ng-icon class="text-[length:--spacing(4)]" name="lucideUserPlus" />
        {{ 'general.invite' | transloco }}
      </button>

      <div class="grid gap-2">
        <div hlmTableContainer>
          <table
            [dataSource]="teamUsersStore.entities()"
            [hlmSortActive]="teamUsersStore.sortBy()"
            [hlmSortDirection]="teamUsersStore.sortDirection()"
            hlm-data-table
            hlmSort>
            <ng-container hlmColumnDef="id.user.name">
              <th *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                {{ 'general.name' | transloco }}
              </th>
              <td *hlmCellDef="let element" hlm-cell>
                <div class="flex items-center gap-3">
                  <hlm-avatar class="rounded-lg after:rounded-lg">
                    <span class="rounded-lg" hlmAvatarFallback>
                      {{ element.user.name | initials }}
                    </span>
                  </hlm-avatar>
                  <div class="min-w-0">
                    <div class="flex items-center gap-2 font-medium">
                      {{ element.user.name }}
                      @if (element.user.id === profileStore.id()) {
                        <span hlmBadge variant="secondary">
                          {{ 'team.members.you' | transloco }}
                        </span>
                      }
                    </div>
                    <span class="text-muted-foreground">{{ element.user.email }}</span>
                  </div>
                </div>
              </td>
            </ng-container>

            <ng-container hlmColumnDef="role">
              <th *hlmHeaderCellDef hlm-header-cell>{{ 'general.role' | transloco }}</th>
              <td *hlmCellDef="let element" hlm-cell>
                @let selectId = 'role-' + element.user.id;
                <label class="sr-only" [for]="selectId">
                  {{ 'team.members.roleOf' | transloco: {name: element.user.name} }}
                </label>
                <!-- t(general.roles.ADMIN, general.roles.MEMBER) -->
                <hlm-select
                  [disabled]="element.user.id === profileStore.id()"
                  [itemToString]="roleLabel()"
                  [value]="element.role"
                  (valueChange)="setRole(element, $event)">
                  <hlm-select-trigger class="w-32" [buttonId]="selectId" size="sm">
                    <hlm-select-value />
                  </hlm-select-trigger>
                  <hlm-select-content *hlmSelectPortal>
                    @for (role of roles; track role) {
                      <hlm-select-item [value]="role">{{ roleLabel()(role) }}</hlm-select-item>
                    }
                  </hlm-select-content>
                </hlm-select>
              </td>
            </ng-container>

            <ng-container hlmColumnDef="invitedBy.name">
              <th *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                {{ 'team.settings.invitedBy' | transloco }}
              </th>
              <td *hlmCellDef="let element" hlm-cell>
                @if (element.invitedBy; as invitedBy) {
                  {{ invitedBy.name }}
                } @else {
                  <span class="text-muted-foreground">
                    {{ 'team.members.creator' | transloco }}
                  </span>
                }
              </td>
            </ng-container>

            <ng-container hlmColumnDef="createdAt">
              <th *hlmHeaderCellDef hlm-header-cell hlm-sort-header>
                {{ 'team.settings.joinedAt' | transloco }}
              </th>
              <td *hlmCellDef="let element" hlm-cell>
                <pu-relative-time [value]="element.invitedAt" format="yyyy.MM.dd HH:mm:ss" />
              </td>
            </ng-container>

            <ng-container hlmColumnDef="actions">
              <th *hlmHeaderCellDef hlm-header-cell>
                <span class="sr-only">{{ 'general.options' | transloco }}</span>
              </th>
              <td *hlmCellDef="let element" hlm-cell>
                @if (canRemove(element)) {
                  <button
                    [attr.aria-label]="
                      'team.members.removeName' | transloco: {name: element.user.name}
                    "
                    (click)="
                      teamUsersStore.remove({
                        teamId: teamId(),
                        userId: element.user.id,
                        name: element.user.name,
                      })
                    "
                    hlmBtn
                    size="sm"
                    type="button"
                    variant="ghost">
                    <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPersonDash" />
                    {{ 'team.members.remove' | transloco }}
                  </button>
                }
              </td>
            </ng-container>

            <tr *hlmHeaderRowDef="teamUsersStore.columnsToDisplay()" hlm-header-row></tr>
            <tr *hlmRowDef="let row; columns: teamUsersStore.columnsToDisplay()" hlm-row></tr>
          </table>
        </div>

        <pu-table-loading-bar [loading]="teamUsersStore.isPending()" />

        <hlm-paginator
          [pageSizeOptions]="[10, 20, 50, 100, 200]"
          [pageSize]="teamUsersStore.size()"
          [pageIndex]="teamUsersStore.page()"
          [length]="teamUsersStore.totalElements()"
          showFirstLastButtons />
      </div>
    </pu-settings-card>
  `,
  styles: `
    @reference "#styles.css";

    .hlm-column-role {
      @apply w-36;
    }

    .hlm-column-actions {
      @apply w-32 text-end;
    }
  `,
  selector: 'pu-team-user-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TableLoadingBar,
    RelativeTimeWithTooltip,
    TranslocoPipe,
    InitialsPipe,
    HlmTableContainer,
    HlmPaginatorImports,
    HlmDataTableImports,
    HlmSortImports,
    HlmAvatarImports,
    HlmBadgeImports,
    HlmButtonImports,
    NgIcon,
    HlmSelectImports,
    SettingsCard,
  ],
})
export class TeamUserTable {
  protected readonly teamUsersStore = inject(TeamUsersStore);
  protected readonly profileStore = inject(ProfileStore);
  private readonly dialog = inject(HlmDialogService);

  protected readonly roles = ['ADMIN', 'MEMBER'] as const;
  protected readonly roleLabel = injectLabel((role: string) => `general.roles.${role}`);
  /** The server refuses to remove whoever invited you */
  private readonly ownInviterId = computed(
    () =>
      this.teamUsersStore.entities().find((it) => it.user.id === this.profileStore.id())?.invitedBy
        ?.id,
  );

  readonly teamId = input.required<string>();

  private readonly paginator = viewChild.required(HlmPaginator);
  private readonly sort = viewChild.required(HlmSort);

  constructor() {
    this.teamUsersStore.setHlmPaginator(this.paginator);
    this.teamUsersStore.setHlmSort(this.sort);

    this.teamUsersStore.load(
      computed(() => ({
        teamId: this.teamId(),
        ...this.teamUsersStore.pageable(),
      })),
    );
  }

  protected canRemove(it: BackendType['TeamUserResponse']) {
    return (
      !!it.invitedBy && it.user.id !== this.profileStore.id() && it.user.id !== this.ownInviterId()
    );
  }

  protected setRole(it: BackendType['TeamUserResponse'], role: unknown) {
    if ((role === 'ADMIN' || role === 'MEMBER') && role !== it.role) {
      this.teamUsersStore.setRole({teamId: this.teamId(), userId: it.user.id, role});
    }
  }

  protected openInviteDialog() {
    this.dialog.open(TeamInviteDialog, {
      context: {
        teamId: this.teamId(),
      },
    });
  }
}
