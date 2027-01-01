import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';

import {TableEmpty} from '@app/components';
import {SettingsCard} from '@app/components/settings';
import {TeamInvitesStore} from '@app/services';

import {TeamInviteTable} from './team-invite-table';

@Component({
  template: `
    <pu-settings-card
      [title]="'team.edit.openInvites' | transloco"
      [description]="'team.invitesDescription' | transloco"
      icon="lucideMail">
      <!-- The table sets the sorting of the store, so it stays even if there is nothing to show -->
      <div [class.hidden]="teamInvitesStore.isEmpty()"><pu-team-invite-table /></div>
      @if (teamInvitesStore.isEmpty()) {
        <!-- t(team.settings.noInvites, team.invitesEmpty) i(lucideMailCheck) -->
        <pu-table-empty
          class="mt-0"
          description="team.invitesEmpty"
          icon="lucideMailCheck"
          title="team.settings.noInvites" />
      }
    </pu-settings-card>
  `,
  selector: 'pu-team-invite-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoPipe, SettingsCard, TableEmpty, TeamInviteTable],
})
export class TeamInviteList {
  protected readonly teamInvitesStore = inject(TeamInvitesStore);

  readonly teamId = input.required<string>();

  constructor() {
    this.teamInvitesStore.load(
      computed(() => ({
        teamId: this.teamId(),
        ...this.teamInvitesStore.pageable(),
      })),
    );
  }
}
